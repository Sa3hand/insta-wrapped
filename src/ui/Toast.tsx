import { useEffect, useRef, useState } from 'preact/hooks';

const SHOWN_MS = 4000;

/** A short message that clears itself. The live region stays in the page so screen readers hear each one. */
export function useToast(): [text: string, show: (text: string) => void] {
  const [text, setText] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = (t: string) => {
    clearTimeout(timer.current);
    setText(t);
    timer.current = setTimeout(() => setText(''), SHOWN_MS);
  };
  return [text, show];
}

export function Toast({ text }: { text: string }) {
  return <p class="toast sticker no-tape chip" role="status">{text}</p>;
}
