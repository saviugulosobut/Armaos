import { Component, Suspense, type ReactNode } from "react";
export default class AppBoundary extends Component<{ children: ReactNode }> {
  state = { error: "" };
  static getDerivedStateFromError(e: unknown) {
    return { error: String(e) };
  }
  render() {
    if (this.state.error)
      return (
        <div role="alert" className="pad">
          <p>Falha ao abrir este aplicativo: {this.state.error}</p>Recarregue a
          página para tentar novamente.
        </div>
      );
    return (
      <Suspense fallback={<p>Carregando…</p>}>{this.props.children}</Suspense>
    );
  }
}
