export function LoadingScreen({ done, total, mouse }: { done: number; total: number; mouse: boolean }) {
  return (
    <main class="page bg-paper" aria-busy="true">
      <span class="tag">Insta Wrapped</span>
      <h1 class="display">Reading your export</h1>
      <div
        class="meter" role="progressbar" aria-label="Files read"
        {...(total ? { 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done } : {})}
      >
        <i style={{ transform: `scaleX(${total ? done / total : 0})` }} />
      </div>
      <p class="sub num">{total ? `${done} of ${total} files` : 'Opening the files'}</p>
      <p class="sub">Everything stays on this {mouse ? 'computer' : 'phone'}.</p>
    </main>
  );
}
