import { useEffect, useState } from "react";
type Field = HTMLInputElement | HTMLTextAreaElement;
export default function GestureKeyboard() {
  const [field, set] = useState<Field | null>(null),
    [shift, cap] = useState(false);
  useEffect(() => {
    const open = (e: Event) => set((e as CustomEvent<Field>).detail);
    const focus = (e: FocusEvent) => {
      if (!(e.target as HTMLElement)?.closest(".gestureKeyboard"))
        set((current) => (current === e.target ? current : null));
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") set(null);
    };
    window.addEventListener("workspace-keyboard", open);
    document.addEventListener("focusin", focus);
    document.addEventListener("keydown", esc);
    const observer = new MutationObserver(() =>
      set((current) =>
        current && !current.closest("[hidden]") && current.isConnected
          ? current
          : null,
      ),
    );
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
    return () => {
      window.removeEventListener("workspace-keyboard", open);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("keydown", esc);
      observer.disconnect();
    };
  }, []);
  if (!field) return null;
  function type(key: string) {
    if (!field?.isConnected) return;
    const a = field.selectionStart ?? field.value.length,
      b = field.selectionEnd ?? a;
    if (key === "Enter" && !(field instanceof HTMLTextAreaElement)) {
      set(null);
      field.form?.requestSubmit();
      return;
    }
    const value =
      key === "Backspace"
        ? ""
        : key === "Enter"
          ? "\n"
          : shift
            ? key.toUpperCase()
            : key;
    const start =
      key === "Backspace" && a === b
        ? Math.max(0, a - ([...field.value.slice(0, a)].at(-1)?.length ?? 0))
        : a;
    if (
      field.maxLength >= 0 &&
      field.value.length - (b - start) + value.length > field.maxLength
    )
      return;
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(field),
      "value",
    )?.set?.call(
      field,
      field.value.slice(0, start) + value + field.value.slice(b),
    );
    field.focus();
    field.setSelectionRange(start + value.length, start + value.length);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  return (
    <aside className="gestureKeyboard" aria-label="Teclado virtual">
      {["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm", "áéíóúãõç./"].map(
        (row) => (
          <div key={row}>
            {[...row].map((key) => (
              <button
                key={key}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => type(key)}
              >
                {shift ? key.toUpperCase() : key}
              </button>
            ))}
          </div>
        ),
      )}
      <div>
        <button onClick={() => cap(!shift)} aria-pressed={shift}>
          Maiúsc.
        </button>
        <button onClick={() => type(" ")}>Espaço</button>
        <button onClick={() => type("Backspace")}>Apagar</button>
        <button onClick={() => type("Enter")}>Enter</button>
        <button onClick={() => set(null)}>Fechar</button>
      </div>
    </aside>
  );
}
