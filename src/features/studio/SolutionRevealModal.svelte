<script lang="ts">
  interface SolutionRevealModalProps {
    isOpen: boolean;
    onCancel: () => void;
    onConfirm: () => void;
  }

  let { isOpen, onCancel, onConfirm }: SolutionRevealModalProps = $props();
</script>

{#if isOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    onclick={onCancel}
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs"
  >
    <div
      onclick={(e) => e.stopPropagation()}
      class="w-full max-w-sm bg-white dark:bg-slate-900 card-lingo rounded-3xl p-6 border-2 border-b-6 border-slate-300 dark:border-slate-700"
    >
      <h3 class="text-lg font-black font-display text-ink mb-2">
        Reveal Solution?
      </h3>
      <p class="text-xs text-slate-600 dark:text-slate-300 mb-5 leading-relaxed font-medium">
        Revealing the solution will overwrite your current editor draft with the working code and mark this lesson as assisted.
      </p>
      <div class="flex justify-end gap-2.5">
        <button
          type="button"
          onclick={onCancel}
          class="btn-lingo-neutral text-xs py-1.5 px-3.5"
        >
          Cancel
        </button>
        <button
          type="button"
          data-sound="none"
          onclick={onConfirm}
          class="btn-lingo-html text-xs py-1.5 px-3.5"
        >
          Reveal Code
        </button>
      </div>
    </div>
  </div>
{/if}
