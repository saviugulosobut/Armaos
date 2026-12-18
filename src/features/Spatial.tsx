import { useEffect, useRef, useState, type RefObject } from "react";
import { ScanLine, Maximize, Compass } from "lucide-react";
type Props = {
  root: RefObject<HTMLElement | null>;
  stopCamera: () => void;
  notify: (text: string) => void;
};
function yaw(angle: number) {
  const r = (angle * Math.PI) / 180;
  return Math.atan2(Math.sin(r), Math.cos(r));
}
export default function Spatial({ root, stopCamera, notify }: Props) {
  const xr = useRef<XRSession | null>(null),
    reset = useRef<() => void>(() => {});
  const [supported, support] = useState(false),
    [active, setActive] = useState(false),
    [pending, setPending] = useState(false),
    [motion, toggleMotion] = useState(false);
  useEffect(() => {
    let mounted = true;
    void navigator.xr
      ?.isSessionSupported("immersive-ar")
      .then((v) => {
        if (mounted) support(v);
      })
      .catch(() => {});
    return () => {
      mounted = false;
      void xr.current?.end().catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (!motion || active) return;
    const surface = root.current;
    let baseline: { a: number; b: number } | undefined,
      received = false,
      last = 0;
    const update = (event: DeviceOrientationEvent) => {
      if (
        event.alpha === null ||
        event.beta === null ||
        performance.now() - last < 45
      )
        return;
      last = performance.now();
      received = true;
      baseline ??= { a: event.alpha, b: event.beta };
      const bound = (n: number) => Math.max(-22, Math.min(22, n));
      surface?.style.setProperty(
        "--scene-x",
        bound(-yaw(event.alpha - baseline.a) * 32) + "px",
      );
      surface?.style.setProperty(
        "--scene-y",
        bound((event.beta - baseline.b) * 0.6) + "px",
      );
    };
    reset.current = () => {
      baseline = undefined;
      surface?.style.removeProperty("--scene-x");
      surface?.style.removeProperty("--scene-y");
    };
    window.addEventListener("deviceorientation", update);
    const timer = setTimeout(() => {
      if (!received) {
        notify("O dispositivo não enviou dados de orientação.");
        toggleMotion(false);
      }
    }, 2400);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("deviceorientation", update);
      reset.current();
    };
  }, [motion, active, root, notify]);
  async function changeMotion() {
    if (motion) {
      toggleMotion(false);
      return;
    }
    try {
      const sensor =
        window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
          requestPermission?: () => Promise<string>;
        };
      if (!sensor) throw Error("Orientação indisponível");
      if (
        sensor.requestPermission &&
        (await sensor.requestPermission()) !== "granted"
      )
        throw Error("Permissão de orientação negada");
      toggleMotion(true);
    } catch (e) {
      notify((e as Error).message);
    }
  }
  async function start() {
    if (pending || !root.current || !navigator.xr) return;
    setPending(true);
    let session: XRSession | undefined;
    try {
      session = await navigator.xr.requestSession("immersive-ar", {
        requiredFeatures: ["dom-overlay"],
        domOverlay: { root: root.current },
      });
      xr.current = session;
      session.addEventListener(
        "end",
        () => {
          xr.current = null;
          setActive(false);
          root.current?.removeAttribute("data-xr");
        },
        { once: true },
      );
      if (!session.domOverlayState) throw Error("Sobreposição indisponível");
      const gl = document
        .createElement("canvas")
        .getContext("webgl", { alpha: true, xrCompatible: true });
      if (!gl) throw Error("WebGL indisponível");
      await gl.makeXRCompatible();
      const layer = new XRWebGLLayer(session, gl);
      session.updateRenderState({ baseLayer: layer });
      stopCamera();
      toggleMotion(false);
      setActive(true);
      root.current.dataset.xr = "true";
      const frame = () => {
        if (xr.current !== session) return;
        gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        session!.requestAnimationFrame(frame);
      };
      session.requestAnimationFrame(frame);
    } catch (e) {
      await session?.end().catch(() => {});
      notify("AR imersiva: " + (e as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="spatialTools">
      <button
        title="Tela cheia"
        onClick={async () => {
          try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else if (root.current?.requestFullscreen)
              await root.current.requestFullscreen();
            else notify("Tela cheia indisponível neste navegador.");
          } catch {
            notify("O navegador não permitiu tela cheia.");
          }
        }}
      >
        <Maximize /> Tela cheia
      </button>
      <button
        title="Orientação do fundo"
        aria-pressed={motion}
        onClick={changeMotion}
      >
        <Compass /> Orientação
      </button>
      {motion && (
        <button onClick={() => reset.current()}>Recentrar fundo</button>
      )}
      {supported ? (
        <button
          disabled={pending}
          onClick={() =>
            active
              ? void xr.current
                  ?.end()
                  .catch(() => notify("Não foi possível sair da AR"))
              : void start()
          }
        >
          <ScanLine /> {active ? "Sair da AR" : "AR imersiva"}
        </button>
      ) : (
        <small>AR imersiva indisponível neste dispositivo.</small>
      )}
    </div>
  );
}
