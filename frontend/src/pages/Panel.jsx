/**
 * VISTA del panel principal: indicadores del día, alertas de insumos
 * y raciones de la última semana. El ADMIN ve el resumen por comedor.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso, Cargando, Kpi, SelectorComedor } from '../components/ui';
import { fechaCorta, fechaLarga, num } from '../utils/formato';

function GraficoSemana({ serie }) {
  const max = Math.max(...serie.map((d) => d.total), 1);
  return (
    <div className="tarjeta">
      <h2 className="mb-3 font-bold">Raciones de los últimos 7 días</h2>
      <div className="flex h-40 items-end gap-2" role="img"
        aria-label={`Raciones por día: ${serie.map((d) => `${fechaCorta(d.fecha)} ${d.total}`).join(', ')}`}>
        {serie.map((d) => (
          <div key={d.fecha} className="flex h-full flex-1 flex-col items-center gap-1">
            <span className="text-xs font-bold text-slate-600">{d.total || ''}</span>
            <div className="flex w-full flex-1 items-end">
              <div className="w-full rounded-t-md bg-marca-600" style={{ height: `${Math.max((d.total / max) * 100, 2)}%` }} />
            </div>
            <span className="text-[11px] capitalize text-slate-500">
              {new Date(`${d.fecha}T12:00:00`).toLocaleDateString('es-PE', { weekday: 'short' })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Panel() {
  const { usuario } = useAuth();
  const esAdmin = usuario.rol === 'ADMIN';
  const [comedorId, setComedorId] = useState('');
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setDatos(null);
    api.get('/reportes/resumen', { params: comedorId ? { comedorId } : {} })
      .then(({ data }) => setDatos(data))
      .catch((err) => setError(mensajeError(err)));
  }, [comedorId]);

  if (error) return <Aviso tipo="error">{error}</Aviso>;
  if (!datos) return <Cargando />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Hoy, {fechaLarga(datos.hoy)}</h1>

      {esAdmin && <SelectorComedor valor={comedorId} onCambiar={setComedorId} />}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi valor={num(datos.servidasHoy)} texto="Raciones servidas hoy" />
        <Kpi valor={num(datos.gratuitasHoy)} texto="Raciones gratuitas hoy" />
        <Kpi valor={num(datos.beneficiariosActivos)} texto="Beneficiarios activos" />
        <Kpi valor={datos.alertas.length} texto="Alertas de insumos" color={datos.alertas.length ? 'text-red-600' : 'text-verde-600'} />
      </div>

      {datos.alertas.length > 0 && (
        <section aria-label="Alertas de insumos" className="space-y-2">
          {datos.alertas.map((a) => (
            <div key={`${a.insumoId}-${a.tipo}`}
              className={`rounded-xl px-3 py-2 text-sm ${a.tipo === 'STOCK' ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800'}`}>
              {a.tipo === 'STOCK'
                ? <>⚠️ <b>{a.nombre}</b>: quedan {num(a.stockActual)} {a.unidad} (mínimo {num(a.stockMinimo)} {a.unidad})</>
                : <>⛔ <b>{a.nombre}</b>: vence el {fechaCorta(a.fechaVencimiento)}</>}
              {esAdmin && a.comedor && <span className="opacity-75"> · {a.comedor}</span>}
            </div>
          ))}
        </section>
      )}

      <GraficoSemana serie={datos.serie} />

      {!esAdmin && datos.servidasHoy === 0 && (
        <Link to="/raciones" className="btn-verde w-full">🍽️ Registrar las raciones de hoy</Link>
      )}

      {datos.comedores && (
        <div className="tarjeta overflow-x-auto">
          <h2 className="mb-3 font-bold">Resumen por comedor</h2>
          <table className="w-full text-left text-sm">
            <thead className="text-slate-500">
              <tr><th className="py-2">Comedor</th><th>Distrito</th><th className="text-right">Beneficiarios</th><th className="text-right">Raciones hoy</th><th className="text-right">Alertas</th></tr>
            </thead>
            <tbody>
              {datos.comedores.map((c) => (
                <tr key={c.id} className="border-t border-slate-100">
                  <td className="py-2 font-bold">{c.nombre}</td>
                  <td>{c.distrito}</td>
                  <td className="text-right">{c.beneficiarios}</td>
                  <td className="text-right">{c.racionesHoy}</td>
                  <td className={`text-right font-bold ${c.alertas ? 'text-red-600' : 'text-verde-600'}`}>{c.alertas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
