<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';

  export type FrameMode = 'inline' | 'expanded' | 'fullscreen' | 'minimized';

  interface Props {
    mode: FrameMode;
    ariaLabel?: string;
    onEscape?: () => void;
    onBackdropClick?: () => void;
    class?: string;
    children: Snippet;
    minimizedBar?: Snippet;
  }

  let {
    mode,
    ariaLabel = 'Interactive visualizer',
    onEscape,
    onBackdropClick,
    class: className = '',
    children,
    minimizedBar
  }: Props = $props();

  let isOverlay = $derived(mode === 'expanded' || mode === 'fullscreen');

  function portalToBody(node: HTMLElement) {
    if (typeof document !== 'undefined' && document.body) {
      document.body.appendChild(node);
    }

    return {
      destroy() {
        node.remove();
      }
    };
  }

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('mindmap-modal-open', isOverlay);
    }
  });

  onDestroy(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('mindmap-modal-open');
    }
  });

  function handleWindowKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && isOverlay && onEscape) {
      e.preventDefault();
      e.stopPropagation();
      onEscape();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeyDown} />

{#if mode === 'minimized'}
  {#if minimizedBar}
    <div
      use:portalToBody
      class="fixed bottom-16 right-4 sm:right-6 z-[9998] max-w-[calc(100vw-2rem)]"
      role="region"
      aria-label={`Minimized ${ariaLabel}`}
    >
      {@render minimizedBar()}
    </div>
  {/if}
{:else if isOverlay}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    use:portalToBody
    tabindex="-1"
    onclick={() => mode === 'expanded' && onBackdropClick?.()}
    class={`fixed inset-0 z-[9999] flex items-center justify-center transition-all duration-150 focus:outline-none ${
      mode === 'fullscreen'
        ? 'bg-canvas p-0'
        : 'bg-slate-900/70 backdrop-blur-[2px] p-2 sm:p-5'
    }`}
    role="dialog"
    aria-modal="true"
    aria-label={ariaLabel}
  >
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      onclick={(e) => e.stopPropagation()}
      class={`flex flex-col min-w-0 min-h-0 overflow-hidden bg-surface transition-all duration-150 ${
        mode === 'fullscreen'
          ? 'w-screen h-dvh rounded-none border-0 shadow-none'
          : 'w-full max-w-[1440px] h-[92vh] rounded-3xl border-2 border-ink shadow-brutal'
      } ${className}`}
    >
      {@render children()}
    </div>
  </div>
{:else}
  <div class={`flex flex-col min-w-0 min-h-0 h-full w-full overflow-hidden ${className}`}>
    {@render children()}
  </div>
{/if}
