use serde::Serialize;
use tauri::{Emitter, Manager};
use tauri_plugin_updater::UpdaterExt;

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct UpdateProgress {
  stage: String,
  percent: Option<u8>,
  downloaded: u64,
  total: Option<u64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ChannelUpdateInfo {
  version: String,
  body: Option<String>,
  channel: String,
}

fn channel_endpoint(channel: &str) -> Result<tauri::Url, String> {
  let raw = if channel == "beta" {
    "https://github.com/learnnishkaam/weblove/releases/download/beta/latest.json"
  } else {
    "https://github.com/learnnishkaam/weblove/releases/latest/download/latest.json"
  };

  raw.parse().map_err(|e| format!("{e}"))
}

fn build_channel_updater(
  app: &tauri::AppHandle,
  channel: &str,
) -> Result<tauri_plugin_updater::Updater, String> {
  let endpoint = channel_endpoint(channel)?;
  let mut builder = app
    .updater_builder()
    .endpoints(vec![endpoint])
    .map_err(|e| e.to_string())?;

  if channel == "beta" {
    builder = builder.version_comparator(|current, update| {
      let remote = &update.version;
      if remote > &current {
        return true;
      }
      // Allow 1.0.0 base builds (without prerelease suffix) to detect 1.0.0-beta.X releases
      current.pre.is_empty()
        && !remote.pre.is_empty()
        && remote.major == current.major
        && remote.minor == current.minor
        && remote.patch == current.patch
    });
  }

  builder.build().map_err(|e| e.to_string())
}

#[tauri::command]
async fn check_channel_update(
  app: tauri::AppHandle,
  channel: String,
) -> Result<Option<ChannelUpdateInfo>, String> {
  let updater = build_channel_updater(&app, &channel)?;

  match updater.check().await.map_err(|e| e.to_string())? {
    Some(update) => Ok(Some(ChannelUpdateInfo {
      version: update.version.clone(),
      body: update.body.clone(),
      channel,
    })),
    None => Ok(None),
  }
}

#[tauri::command]
fn get_app_version(app: tauri::AppHandle) -> String {
  app.package_info().version.to_string()
}

fn emit_update_progress(app: &tauri::AppHandle, stage: &str, percent: Option<u8>) {
  let _ = app.emit(
    "update-progress",
    UpdateProgress {
      stage: stage.into(),
      percent,
      downloaded: 0,
      total: None,
    },
  );
}

#[cfg(target_os = "linux")]
async fn install_flatpak_from_url(app: &tauri::AppHandle, url: String) -> Result<(), String> {
  emit_update_progress(app, "downloading", None);

  let cache_dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
  std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
  let bundle_path = cache_dir.join("WebLove-x86_64.flatpak");
  let bundle_path_dl = bundle_path.clone();

  let dl_result = tauri::async_runtime::spawn_blocking(move || {
    std::process::Command::new("curl")
      .args(["-fsSL", "-o"])
      .arg(&bundle_path_dl)
      .arg(&url)
      .output()
  })
  .await
  .map_err(|e| format!("Failed to join Flatpak download task: {e}"))?
  .map_err(|e| format!("Failed to download Flatpak update: {e}"))?;

  if !dl_result.status.success() {
    let stderr = String::from_utf8_lossy(&dl_result.stderr).trim().to_string();
    return Err(if stderr.is_empty() {
      "Failed to download WebLove-x86_64.flatpak from release".into()
    } else {
      format!("Failed to download Flatpak update: {stderr}")
    });
  }

  emit_update_progress(app, "installing", Some(100));

  let bundle_path_install = bundle_path.clone();
  let install_output = tauri::async_runtime::spawn_blocking(move || {
    let output = std::process::Command::new("flatpak-spawn")
      .args([
        "--host",
        "sh",
        "-c",
        "if flatpak info --user com.weblove.studio >/dev/null 2>&1; then \
           flatpak install --user -y --noninteractive --bundle --reinstall \"$1\"; \
         elif command -v pkexec >/dev/null 2>&1; then \
           pkexec flatpak install --system -y --noninteractive --bundle --reinstall \"$1\"; \
         else \
           flatpak install --system -y --bundle --reinstall \"$1\"; \
         fi",
        "_",
      ])
      .arg(&bundle_path_install)
      .output();
    let _ = std::fs::remove_file(&bundle_path_install);
    output
  })
  .await
  .map_err(|e| format!("Failed to join Flatpak installer task: {e}"))?
  .map_err(|e| format!("Failed to launch host Flatpak installer: {e}"))?;

  if !install_output.status.success() {
    if install_output.status.code() == Some(126) {
      return Err("Flatpak update was cancelled".into());
    }
    let stderr = String::from_utf8_lossy(&install_output.stderr).trim().to_string();
    let stdout = String::from_utf8_lossy(&install_output.stdout).trim().to_string();
    let detail = if !stderr.is_empty() { stderr } else { stdout };
    return Err(if detail.is_empty() {
      "Flatpak update installation failed or was cancelled".into()
    } else {
      format!("Flatpak update failed: {detail}")
    });
  }

  let _ = std::process::Command::new("flatpak-spawn")
    .args([
      "--host",
      "sh",
      "-c",
      "nohup flatpak run com.weblove.studio >/dev/null 2>&1 &",
    ])
    .status();
  app.exit(0);
  Ok(())
}

#[cfg(target_os = "linux")]
async fn install_appimage_from_url(
  app: &tauri::AppHandle,
  appimage_path: std::path::PathBuf,
  url: String,
) -> Result<(), String> {
  use std::os::unix::fs::PermissionsExt;

  emit_update_progress(app, "downloading", None);

  let cache_dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
  std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
  let staged_path = cache_dir.join("WebLove-update.AppImage");
  let staged_dl = staged_path.clone();

  let dl_result = tauri::async_runtime::spawn_blocking(move || {
    std::process::Command::new("curl")
      .args(["-fsSL", "-o"])
      .arg(&staged_dl)
      .arg(&url)
      .output()
  })
  .await
  .map_err(|e| format!("Failed to join AppImage download task: {e}"))?
  .map_err(|e| format!("Failed to download AppImage update: {e}"))?;

  if !dl_result.status.success() {
    let stderr = String::from_utf8_lossy(&dl_result.stderr).trim().to_string();
    return Err(if stderr.is_empty() {
      "Failed to download AppImage from release".into()
    } else {
      format!("Failed to download AppImage update: {stderr}")
    });
  }

  emit_update_progress(app, "installing", Some(100));

  let parent_dir = appimage_path
    .parent()
    .ok_or_else(|| "Unable to determine AppImage directory".to_string())?;
  let temp_target = parent_dir.join(".weblove-update.AppImage.tmp");

  if std::fs::rename(&staged_path, &temp_target).is_err() {
    std::fs::copy(&staged_path, &temp_target)
      .map_err(|e| format!("Failed to stage AppImage update: {e}"))?;
    let _ = std::fs::remove_file(&staged_path);
  }

  std::fs::set_permissions(&temp_target, std::fs::Permissions::from_mode(0o755))
    .map_err(|e| format!("Failed to mark AppImage executable: {e}"))?;

  std::fs::rename(&temp_target, &appimage_path)
    .map_err(|e| format!("Failed to replace AppImage: {e}"))?;

  let _ = std::process::Command::new(&appimage_path)
    .stdin(std::process::Stdio::null())
    .stdout(std::process::Stdio::null())
    .stderr(std::process::Stdio::null())
    .spawn();

  app.exit(0);
  Ok(())
}

#[tauri::command]
async fn install_channel_update(
  app: tauri::AppHandle,
  channel: String,
  tag: Option<String>,
  version: Option<String>,
  app_image_url: Option<String>,
  windows_setup_url: Option<String>,
  flatpak_url: Option<String>,
) -> Result<(), String> {
  let manifest_update = match build_channel_updater(&app, &channel) {
    Ok(updater) => updater.check().await.ok().flatten(),
    Err(_) => None,
  };

  if let Some(update) = manifest_update {
    #[cfg(target_os = "linux")]
    if std::path::Path::new("/.flatpak-info").exists() {
      let resolved_tag = if channel == "beta" {
        "beta".to_string()
      } else {
        format!("v{}", update.version)
      };
      let url = flatpak_url.unwrap_or_else(|| {
        format!("https://github.com/learnnishkaam/weblove/releases/download/{resolved_tag}/WebLove-x86_64.flatpak")
      });
      return install_flatpak_from_url(&app, url).await;
    }

    let mut downloaded: u64 = 0;
    let app_dl = app.clone();
    let app_done = app.clone();

    update
      .download_and_install(
        move |chunk_len, content_len| {
          downloaded += chunk_len as u64;
          let percent = content_len.and_then(|total| {
            if total == 0 {
              None
            } else {
              Some(((downloaded.saturating_mul(100)) / total).min(100) as u8)
            }
          });
          let _ = app_dl.emit(
            "update-progress",
            UpdateProgress {
              stage: "downloading".into(),
              percent,
              downloaded,
              total: content_len,
            },
          );
        },
        move || {
          emit_update_progress(&app_done, "installing", Some(100));
        },
      )
      .await
      .map_err(|e| e.to_string())?;
    app.restart();
  }

  let resolved_tag = tag
    .or_else(|| version.as_ref().map(|v| format!("v{v}")))
    .unwrap_or_else(|| if channel == "beta" { "beta".into() } else { "latest".into() });

  #[cfg(target_os = "linux")]
  {
    if std::path::Path::new("/.flatpak-info").exists() {
      let url = flatpak_url.unwrap_or_else(|| {
        format!("https://github.com/learnnishkaam/weblove/releases/download/{resolved_tag}/WebLove-x86_64.flatpak")
      });
      return install_flatpak_from_url(&app, url).await;
    }

    if let Some(appimage_os) = std::env::var_os("APPIMAGE") {
      let appimage_path = std::path::PathBuf::from(appimage_os);
      let url = app_image_url
        .or_else(|| {
          version.as_ref().map(|v| {
            format!("https://github.com/learnnishkaam/weblove/releases/download/{resolved_tag}/WebLove_{v}_amd64.AppImage")
          })
        })
        .ok_or_else(|| "No AppImage download URL available for this release".to_string())?;
      return install_appimage_from_url(&app, appimage_path, url).await;
    }
  }

  #[cfg(target_os = "windows")]
  {
    let _ = (&app_image_url, &flatpak_url);
    let url = windows_setup_url
      .or_else(|| {
        version.as_ref().map(|v| {
          format!("https://github.com/learnnishkaam/weblove/releases/download/{resolved_tag}/WebLove_{v}_x64-setup.exe")
        })
      })
      .ok_or_else(|| "No Windows installer URL available for this release".to_string())?;

    emit_update_progress(&app, "downloading", None);
    let cache_dir = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
    let installer_path = cache_dir.join("WebLove-setup.exe");
    let installer_dl = installer_path.clone();

    let dl_result = tauri::async_runtime::spawn_blocking(move || {
      std::process::Command::new("curl.exe")
        .args(["-fsSL", "-o"])
        .arg(&installer_dl)
        .arg(&url)
        .output()
    })
    .await
    .map_err(|e| format!("Failed to join Windows download task: {e}"))?
    .map_err(|e| format!("Failed to download Windows installer: {e}"))?;

    if !dl_result.status.success() {
      let stderr = String::from_utf8_lossy(&dl_result.stderr).trim().to_string();
      return Err(if stderr.is_empty() {
        "Failed to download Windows installer from release".into()
      } else {
        format!("Failed to download Windows installer: {stderr}")
      });
    }

    emit_update_progress(&app, "installing", Some(100));
    let _ = std::process::Command::new(&installer_path)
      .arg("/S")
      .spawn();
    app.exit(0);
    return Ok(());
  }

  #[cfg(not(target_os = "windows"))]
  let _ = windows_setup_url;

  Err("Auto-update is only supported in AppImage, Flatpak, or Windows installer builds.".into())
}

#[tauri::command]
fn play_ui_sound(effect: String, volume: Option<f32>) -> Result<(), String> {
  #[cfg(target_os = "linux")]
  {
    let vol = volume.unwrap_or(1.0).clamp(0.0, 1.0);
    if vol <= 0.0 {
      return Ok(());
    }

    let bytes: &[u8] = match effect.as_str() {
      "click" => include_bytes!("../../public/sounds/click.ogg"),
      "tick" => include_bytes!("../../public/sounds/tick.ogg"),
      "pop" => include_bytes!("../../public/sounds/pop.ogg"),
      "success" => include_bytes!("../../public/sounds/success.ogg"),
      "error" => include_bytes!("../../public/sounds/error.ogg"),
      _ => return Err(format!("Unknown sound effect: {effect}")),
    };

    let dir = std::env::temp_dir().join("weblove-ui-sounds");
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let file_path = dir.join(format!("{effect}.ogg"));

    if !file_path.exists() {
      std::fs::write(&file_path, bytes).map_err(|e| e.to_string())?;
    }

    let path_str = file_path.to_string_lossy().to_string();
    let pw_vol = format!("{vol:.2}");
    let pa_vol = format!("--volume={}", (vol * 65536.0).round() as u32);
    let ff_vol = format!("{}", (vol * 100.0).round() as u32);

    let has_pipewire_socket = std::env::var_os("XDG_RUNTIME_DIR")
      .map(|dir| std::path::PathBuf::from(dir).join("pipewire-0").exists())
      .unwrap_or(false);

    let mut players: Vec<(&str, Vec<&str>)> = vec![
      ("paplay", vec![pa_vol.as_str(), path_str.as_str()]),
    ];
    if has_pipewire_socket {
      players.push(("pw-play", vec!["--volume", pw_vol.as_str(), path_str.as_str()]));
    }
    players.push(("ogg123", vec!["-q", path_str.as_str()]));
    players.push((
      "ffplay",
      vec![
        "-volume",
        ff_vol.as_str(),
        "-nodisp",
        "-autoexit",
        "-loglevel",
        "quiet",
        path_str.as_str(),
      ],
    ));

    for (bin, args) in players {
      if let Ok(mut child) = std::process::Command::new(bin)
        .args(&args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .spawn()
      {
        std::thread::spawn(move || {
          let _ = child.wait();
        });
        return Ok(());
      }
    }

    return Err("No Linux CLI audio player available".into());
  }

  #[cfg(not(target_os = "linux"))]
  {
    let _ = (effect, volume);
    Ok(())
  }
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
  if !url.starts_with("https://") && !url.starts_with("http://") {
    return Err("Only http and https URLs are supported".into());
  }

  #[cfg(target_os = "linux")]
  {
    let mut cmd = if std::path::Path::new("/.flatpak-info").exists() {
      let mut c = std::process::Command::new("flatpak-spawn");
      c.args(["--host", "xdg-open", &url]);
      c
    } else {
      let mut c = std::process::Command::new("xdg-open");
      c.arg(&url);
      c
    };

    cmd
      .stdin(std::process::Stdio::null())
      .stdout(std::process::Stdio::null())
      .stderr(std::process::Stdio::null())
      .spawn()
      .map_err(|e| format!("Failed to open URL: {e}"))?;

    return Ok(());
  }

  #[cfg(target_os = "windows")]
  {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;

    std::process::Command::new("cmd")
      .args(["/C", "start", "", &url])
      .creation_flags(CREATE_NO_WINDOW)
      .stdin(std::process::Stdio::null())
      .stdout(std::process::Stdio::null())
      .stderr(std::process::Stdio::null())
      .spawn()
      .map_err(|e| format!("Failed to open URL: {e}"))?;

    return Ok(());
  }

  #[cfg(target_os = "macos")]
  {
    std::process::Command::new("open")
      .arg(&url)
      .stdin(std::process::Stdio::null())
      .stdout(std::process::Stdio::null())
      .stderr(std::process::Stdio::null())
      .spawn()
      .map_err(|e| format!("Failed to open URL: {e}"))?;

    return Ok(());
  }
}

#[tauri::command]
fn open_preview_in_browser(html: String) -> Result<(), String> {
  use std::io::{Read, Write};
  use std::net::TcpListener;
  use std::sync::{Arc, Mutex, OnceLock};

  static PREVIEW_SERVER: OnceLock<(u16, Arc<Mutex<String>>)> = OnceLock::new();

  let (port, shared_html) = if let Some(existing) = PREVIEW_SERVER.get() {
    existing
  } else {
    let listener = TcpListener::bind("127.0.0.1:0")
      .map_err(|e| format!("Failed to start preview server: {e}"))?;
    let port = listener
      .local_addr()
      .map_err(|e| format!("Failed to read preview server port: {e}"))?
      .port();
    let store = Arc::new(Mutex::new(String::new()));
    let store_bg = Arc::clone(&store);

    std::thread::spawn(move || {
      for stream in listener.incoming().flatten() {
        let mut stream = stream;
        let mut buf = [0u8; 2048];
        let _ = stream.read(&mut buf);

        let body = store_bg
          .lock()
          .map(|guard| guard.clone())
          .unwrap_or_default();
        let header = format!(
          "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
          body.len()
        );
        let _ = stream.write_all(header.as_bytes());
        let _ = stream.write_all(body.as_bytes());
        let _ = stream.flush();
      }
    });

    PREVIEW_SERVER.get_or_init(|| (port, store))
  };

  if let Ok(mut guard) = shared_html.lock() {
    *guard = html;
  }

  open_external_url(format!("http://127.0.0.1:{port}/"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_updater::Builder::new().build())
    .plugin(tauri_plugin_process::init())
    .invoke_handler(tauri::generate_handler![
      get_app_version,
      check_channel_update,
      install_channel_update,
      play_ui_sound,
      open_external_url,
      open_preview_in_browser
    ])
    .setup(|app| {
      #[cfg(target_os = "linux")]
      {
        if let Some(window) = app.get_webview_window("main") {
          use gtk::prelude::*;
          use std::cell::Cell;
          use std::rc::Rc;

          if let Ok(gtk_window) = window.gtk_window() {
            gtk_window.add_events(gdk::EventMask::TOUCHPAD_GESTURE_MASK);

            let gesture = gtk::GestureZoom::new(&gtk_window);
            gesture.set_propagation_phase(gtk::PropagationPhase::Capture);

            let last_scale = Rc::new(Cell::new(1.0_f64));

            let begin_scale = Rc::clone(&last_scale);
            gesture.connect_begin(move |g, _| {
              begin_scale.set(1.0);
              g.set_state(gtk::EventSequenceState::Claimed);
            });

            gesture.connect_update(|g, _| {
              g.set_state(gtk::EventSequenceState::Claimed);
            });

            let change_scale = Rc::clone(&last_scale);
            let app_pinch = app.handle().clone();
            gesture.connect_scale_changed(move |g, scale| {
              g.set_state(gtk::EventSequenceState::Claimed);
              let prev = change_scale.get();
              if prev > 0.0 && scale > 0.0 {
                let factor = scale / prev;
                if (factor - 1.0).abs() > 0.002 {
                  change_scale.set(scale);
                  let _ = app_pinch.emit("native-zoom", factor.clamp(0.75, 1.35));
                }
              }
            });

            let end_scale = Rc::clone(&last_scale);
            gesture.connect_end(move |_, _| {
              end_scale.set(1.0);
            });

            let cancel_scale = Rc::clone(&last_scale);
            gesture.connect_cancel(move |_, _| {
              cancel_scale.set(1.0);
            });

            unsafe {
              gtk_window.set_data("weblove-zoom-guard", gesture);
            }
          }

          let app_scroll = app.handle().clone();
          let _ = window.with_webview(move |webview| {
            use webkit2gtk::WebViewExt;
            let view = webview.inner();
            view.add_events(gdk::EventMask::TOUCHPAD_GESTURE_MASK);
            view.set_zoom_level(1.0);
            view.connect_zoom_level_notify(|v| {
              if (v.zoom_level() - 1.0).abs() > f64::EPSILON {
                v.set_zoom_level(1.0);
              }
            });
            view.connect_event(move |_, event| {
              match event.event_type() {
                gdk::EventType::TouchpadPinch => glib::Propagation::Stop,
                gdk::EventType::Scroll => {
                  if let Some(scroll) = event.downcast_ref::<gdk::EventScroll>() {
                    if scroll.state().contains(gdk::ModifierType::CONTROL_MASK) {
                      let factor = match scroll.direction() {
                        gdk::ScrollDirection::Up => Some(1.12),
                        gdk::ScrollDirection::Down => Some(0.89),
                        gdk::ScrollDirection::Smooth => {
                          let (_, dy) = scroll.delta();
                          if dy.abs() > f64::EPSILON {
                            Some((-dy * 0.14).exp().clamp(0.8, 1.25))
                          } else {
                            None
                          }
                        }
                        _ => None,
                      };
                      if let Some(f) = factor {
                        let _ = app_scroll.emit("native-zoom", f);
                      }
                      return glib::Propagation::Stop;
                    }
                  }
                  glib::Propagation::Proceed
                }
                _ => glib::Propagation::Proceed,
              }
            });
          });
        }
      }

      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}
