// Editor de barrios y precio de domicilio. Lo usan el dueño (/admin, todas las sedes,
// puede borrar) y cada sede (/sede, solo la suya: precio, ocultar y agregar).
import { useEffect, useState } from "react";
import { Bike, Loader2, Search, Trash2 } from "lucide-react";
import { slug } from "@/lib/storage";
import { etiquetaSede, nombreCorto, type Sede } from "@/lib/sedes";
import type { Barrio } from "@/lib/negocio";

type Resultado = { ok: boolean; error?: string };

type Props = {
  sedes: Sede[]; // una sola en /sede: no se muestra selector
  cargar: () => Promise<Resultado & { barrios?: Barrio[] }>;
  guardar: (cambiados: Barrio[]) => Promise<Resultado>;
  borrar?: (id: string) => Promise<Resultado>; // solo el dueño
  abajo?: string; // espacio de la barra inferior para el botón fijo
};

const INPUT =
  "w-full h-11 rounded-xl border-2 border-border bg-background px-3 text-base outline-none focus:border-primary transition";

const ordenar = (l: Barrio[]) => [...l].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

export function EditorDomicilios({ sedes, cargar, guardar, borrar, abajo = "bottom-4" }: Props) {
  const [original, setOriginal] = useState<Barrio[] | null>(null);
  const [barrios, setBarrios] = useState<Barrio[]>([]);
  const [sedeId, setSedeId] = useState<number>(sedes[0]?.id ?? 0);
  const [buscar, setBuscar] = useState("");
  const [nuevo, setNuevo] = useState("");
  const [precioMasivo, setPrecioMasivo] = useState("");
  const [pegar, setPegar] = useState("");
  const [verPegar, setVerPegar] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "err"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const recargar = async () => {
    const r = await cargar();
    if (!r.ok) return setAviso({ tipo: "err", texto: r.error ?? "No se pudieron cargar los barrios" });
    const lista = ordenar(r.barrios ?? []);
    setOriginal(lista);
    setBarrios(lista);
  };
  useEffect(() => {
    recargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sede = sedes.find((s) => s.id === sedeId);
  const deSede = barrios.filter((b) => b.sede_id === sedeId);
  const q = slug(buscar);
  const visibles = deSede.filter((b) => !q || slug(b.nombre).includes(q));
  const sinPrecio = deSede.filter((b) => b.activo && b.precio === null).length;
  const cambiados = barrios.filter((b) => JSON.stringify(b) !== JSON.stringify(original?.find((o) => o.id === b.id)));
  const poner = (id: string, c: Partial<Barrio>) => setBarrios((l) => l.map((b) => (b.id === id ? { ...b, ...c } : b)));

  // Si el barrio ya existe en la sede (sin importar tildes), solo se activa y se le pone el precio
  const agregar = (nombre: string, precio: number | null) => {
    const clave = slug(nombre);
    if (!clave) return;
    setBarrios((l) => {
      const ya = l.find((b) => b.sede_id === sedeId && slug(b.nombre) === clave);
      if (ya) return l.map((b) => (b.id === ya.id ? { ...b, precio: precio ?? b.precio, activo: true } : b));
      return ordenar([...l, { id: `s${sedeId}-${clave}`, sede_id: sedeId, nombre, precio, activo: true }]);
    });
  };

  return (
    <div className="space-y-4">
      <section className="bg-card border border-border rounded-2xl shadow-card p-4">
        <p className="text-sm text-muted-foreground">
          El cliente elige su barrio al pedir. Barrio sin precio = "por confirmar": igual puede pedir y se le confirma el
          valor. Oculta los barrios a los que no llegan.
        </p>
      </section>

      {sedes.length > 1 && (
        <div className="flex flex-wrap gap-1 bg-card border border-border rounded-xl p-1">
          {sedes.map((s) => (
            <button
              key={s.id}
              onClick={() => setSedeId(s.id)}
              aria-pressed={sedeId === s.id}
              className={`flex-1 min-w-[8rem] h-10 rounded-lg px-2 text-sm font-semibold ${sedeId === s.id ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              {nombreCorto(s)}
            </button>
          ))}
        </div>
      )}

      {aviso && (
        <p role={aviso.tipo === "err" ? "alert" : "status"} className={`rounded-xl text-sm px-4 py-3 ${aviso.tipo === "err" ? "bg-destructive/10 text-destructive" : "bg-emerald-50 text-emerald-800"}`}>
          {aviso.texto}
        </p>
      )}

      <section className="bg-card border border-border rounded-2xl shadow-card p-4 space-y-3">
        <h2 className="font-display font-bold text-primary flex items-center gap-2">
          <Bike className="h-4 w-4" /> Precio rápido
        </h2>
        <p className="text-xs text-muted-foreground">
          {sinPrecio ? `${sinPrecio} ${sinPrecio === 1 ? "barrio" : "barrios"} sin precio.` : "Todos los barrios activos tienen precio."} Pon un valor y aplícalo
          a todos los que no tienen; luego ajusta los que cuesten distinto.
        </p>
        <div className="flex gap-2">
          <input
            className={INPUT}
            inputMode="numeric"
            placeholder="Ej: 5.000"
            value={precioMasivo ? Number(precioMasivo).toLocaleString("es-CO") : ""}
            onChange={(e) => setPrecioMasivo(e.target.value.replace(/\D/g, ""))}
          />
          <button
            type="button"
            disabled={!precioMasivo || !sinPrecio}
            onClick={() => setBarrios((l) => l.map((b) => (b.sede_id === sedeId && b.activo && b.precio === null ? { ...b, precio: Number(precioMasivo) } : b)))}
            className="shrink-0 h-11 rounded-xl bg-primary text-primary-foreground font-bold px-4 disabled:opacity-40"
          >
            Aplicar
          </button>
        </div>
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (nuevo.trim()) agregar(nuevo.trim(), null);
          setBuscar(nuevo.trim());
          setNuevo("");
        }}
        className="flex gap-2"
      >
        <input className={`${INPUT} bg-card`} value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Nombre del barrio nuevo" aria-label="Barrio nuevo" />
        <button type="submit" disabled={!nuevo.trim()} className="shrink-0 h-11 rounded-xl bg-[#D9731B] text-white font-bold px-4 disabled:opacity-40">
          Agregar
        </button>
      </form>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder={`Buscar entre ${deSede.length} barrios`} className={`${INPUT} pl-9 bg-card`} />
      </div>

      {original === null && aviso?.tipo !== "err" ? (
        <div className="flex justify-center py-10 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <ul className="bg-card border border-border rounded-2xl shadow-card divide-y divide-border overflow-hidden">
          {visibles.map((b) => (
            <li key={b.id} className={`flex items-center gap-2 px-3 py-2 ${b.activo ? "" : "bg-muted/60"}`}>
              <span className={`flex-1 min-w-0 truncate font-medium ${b.activo ? "" : "text-muted-foreground line-through"}`}>{b.nombre}</span>
              <span className="relative w-28 shrink-0">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                <input
                  inputMode="numeric"
                  aria-label={`Domicilio a ${b.nombre}`}
                  placeholder="Por confirmar"
                  disabled={!b.activo}
                  value={b.precio === null ? "" : b.precio.toLocaleString("es-CO")}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "");
                    poner(b.id, { precio: v ? Number(v) : null });
                  }}
                  className="w-full h-9 rounded-lg border-2 border-border bg-background pl-6 pr-2 text-sm outline-none focus:border-primary placeholder:text-xs"
                />
              </span>
              <button type="button" onClick={() => poner(b.id, { activo: !b.activo })} className="shrink-0 h-9 px-2 rounded-lg text-xs font-semibold hover:bg-muted">
                {b.activo ? "Ocultar" : "Mostrar"}
              </button>
              {borrar && (
                <button
                  type="button"
                  aria-label={`Borrar ${b.nombre}`}
                  onClick={async () => {
                    if (original?.some((o) => o.id === b.id)) {
                      const r = await borrar(b.id);
                      if (!r.ok) return setAviso({ tipo: "err", texto: r.error ?? "No se pudo borrar" });
                    }
                    setBarrios((l) => l.filter((x) => x.id !== b.id));
                    setOriginal((l) => (l ?? []).filter((x) => x.id !== b.id));
                  }}
                  className="shrink-0 p-1.5 text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
          {visibles.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">
              No hay barrios con ese nombre. Escríbelo arriba en "Nombre del barrio nuevo" y toca Agregar.
            </li>
          )}
        </ul>
      )}

      <button type="button" onClick={() => setVerPegar((v) => !v)} className="text-sm font-semibold text-primary">
        {verPegar ? "Ocultar" : "¿Tienes la lista en Excel o WhatsApp? Pégala aquí"}
      </button>
      {verPegar && (
        <section className="bg-card border border-border rounded-2xl shadow-card p-4 space-y-3">
          <p className="text-xs text-muted-foreground">Un barrio por línea, con o sin precio: "Manga, 5000" o "Manga 5.000". Si ya existe, se actualiza su precio.</p>
          <textarea className={`${INPUT} h-auto py-2`} rows={5} value={pegar} onChange={(e) => setPegar(e.target.value)} placeholder={"Manga, 5000\nCrespo, 6000\nBocagrande"} />
          <button
            type="button"
            disabled={!pegar.trim()}
            onClick={() => {
              for (const linea of pegar.split("\n")) {
                const m = linea.trim().match(/^(.*?)[\s,;:\t-]*\$?\s*([\d.]+)?$/);
                const nombre = (m?.[1] ?? linea).trim().replace(/[,;:\t-]+$/, "").trim();
                const precio = m?.[2] ? Number(m[2].replace(/\./g, "")) : null;
                if (nombre) agregar(nombre, precio);
              }
              setPegar("");
              setVerPegar(false);
            }}
            className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-bold disabled:opacity-40"
          >
            Agregar a {sede ? etiquetaSede(sede) : "la sede"}
          </button>
        </section>
      )}

      {cambiados.length > 0 && (
      <div className={`sticky ${abajo} z-10`}>
        <button
          type="button"
          disabled={guardando || cambiados.length === 0}
          onClick={async () => {
            setGuardando(true);
            const r = await guardar(cambiados);
            setGuardando(false);
            if (!r.ok) return setAviso({ tipo: "err", texto: r.error ?? "No se pudo guardar. Revisa la conexión e intenta de nuevo." });
            setAviso({ tipo: "ok", texto: `Listo: ${cambiados.length} ${cambiados.length === 1 ? "cambio guardado" : "cambios guardados"}.` });
            recargar();
          }}
          className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-bold shadow-card disabled:opacity-40 flex items-center justify-center gap-2"
        >
          {guardando && <Loader2 className="h-5 w-5 animate-spin" />}
          Guardar {cambiados.length} {cambiados.length === 1 ? "cambio" : "cambios"}
        </button>
      </div>
      )}
    </div>
  );
}
