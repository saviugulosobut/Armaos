import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  RotateCw,
  ArrowUp,
} from "lucide-react";
export default function Browser() {
  const [history, set] = useState(["https://example.org/"]),
    [index, go] = useState(0),
    [key, reload] = useState(0);
  const url = history[index];
  return (
    <div className="column">
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem(
            "url",
          ) as HTMLInputElement;
          try {
            const raw = input.value.trim();
            const next = new URL(raw.includes("://") ? raw : "https://" + raw);
            if (
              !["https:", "http:"].includes(next.protocol) ||
              next.origin === location.origin
            )
              throw Error();
            set([...history.slice(0, index + 1), next.href]);
            go(index + 1);
            reload(key + 1);
          } catch {
            input.setCustomValidity(
              "Insira um endereço externo HTTP ou HTTPS válido",
            );
            input.reportValidity();
          }
        }}
      >
        <button
          type="button"
          title="Voltar"
          disabled={!index}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft />
        </button>
        <button
          type="button"
          title="Avançar"
          disabled={index === history.length - 1}
          onClick={() => go(index + 1)}
        >
          <ArrowRight />
        </button>
        <button
          type="button"
          title="Recarregar"
          onClick={() => reload(key + 1)}
        >
          <RotateCw />
        </button>
        <input
          aria-label="Endereço"
          name="url"
          key={index + ":" + key}
          defaultValue={url}
          required
          onInput={(e) => e.currentTarget.setCustomValidity("")}
        />
        <button title="Ir">
          <ArrowUp />
        </button>
        <a
          title="Abrir em outra aba"
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink />
        </a>
      </form>
      <small>
        Histórico dos endereços digitados. Se o site bloquear a exibição, abra
        em outra aba.
      </small>
      <iframe
        title="Página externa"
        key={key}
        src={url}
        sandbox="allow-forms allow-scripts"
      />
    </div>
  );
}
