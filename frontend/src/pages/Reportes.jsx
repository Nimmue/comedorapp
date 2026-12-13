/**
 * VISTA del reporte mensual para la rendición de cuentas.
 * Se puede imprimir o guardar como PDF desde el navegador.
 */
import { useEffect, useState } from 'react';
import api, { mensajeError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Aviso, Cargando, Kpi, SelectorComedor, Vacio } from '../components/ui';
import { GRUPOS, capitalizar, fechaCorta, hoy, nombreMes, num } from '../utils/formato';

export default function Reportes() {
  const { usuario } = useAuth();
  const [mes, setMes] = useState(hoy().slice(0, 7));
  const [comedorId, setComedorId] = useState('');
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setDatos(null);
    setError('');
    api.get('/reportes/mensual', { params: { mes, ...(comedorId && { comedorId }) } })
      .then(({ data }) => setDatos(data))
      .catch((err) => setError(mensajeError(err)));
  }, [mes, comedorId]);

  const titulo = datos?.comedor?.nombre || usuario.Comedor?.nombre;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold">Reporte mensual</h1>
        <button className="btn-primario" onClick={() => window.print()} disabled={!datos}>⬇ Imprimir / PDF</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 print:hidden">
        <label className="block"><span className="etiqueta">Mes</span>
          <input className="campo" type="month" max={hoy().slice(0, 7)} value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} /></label>
        {usuario.rol === 'ADMIN' && <SelectorComedor valor={comedorId} onCambiar={setComedorId} />}
      </div>

      <Aviso tipo="error">{error}</Aviso>
      {!datos && !error && <Cargando />}

      {datos && (
        <div className="space-y-4">
          <div className="hidden print:block">
            <h1 className="text-2xl font-bold">ComedorApp – Reporte mensual</h1>
            <p>{titulo ? `Comedor ${titulo}` : 'Todos los comedores'} · {capitalizar(nombreMes(datos.mes))}</p>
            <p className="text-sm text-slate-500">Generado el {fechaCorta(hoy())} por {usuario.nombre}</p>
          </div>
          <p className="text-slate-600 print:hidden">
            {titulo ? `Comedor ${titulo}` : 'Todos los comedores'} · {capitalizar(nombreMes(datos.mes))}
          </p>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi valor={num(datos.totalRaciones)} texto="Raciones del mes" />
            <Kpi valor={num(datos.totalGratuitas)} texto="Raciones gratuitas" />
            <Kpi valor={datos.diasAtencion} texto="Días de atención" />
            <Kpi valor={num(datos.promedioDiario)} texto="Promedio diario" />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="tarjeta">
              <h2 className="mb-2 font-bold">Beneficiarios activos por grupo ({datos.beneficiariosActivos})</h2>
              <table className="w-full text-sm">
                <tbody>
                  {datos.porGrupo.map((g) => (
                    <tr key={g.grupo} className="border-b border-slate-100">
                      <td className="py-1.5">{GRUPOS[g.grupo]}</td><td className="text-right font-bold">{g.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="tarjeta">
              <h2 className="mb-2 font-bold">Movimiento de insumos</h2>
              {datos.insumos.length === 0 ? <Vacio>Sin movimientos en el mes.</Vacio> : (
                <table className="w-full text-sm">
                  <thead className="text-slate-500"><tr><th className="py-1 text-left">Insumo</th><th className="text-right">Recibido</th><th className="text-right">Usado</th></tr></thead>
                  <tbody>
                    {datos.insumos.map((i) => (
                      <tr key={i.nombre} className="border-t border-slate-100">
                        <td className="py-1.5">{i.nombre}</td>
                        <td className="text-right text-verde-600">{num(i.entradas)} {i.unidad}</td>
                        <td className="text-right font-bold">{num(i.salidas)} {i.unidad}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <section className="tarjeta">
            <h2 className="mb-2 font-bold">Raciones por día</h2>
            {datos.porDia.length === 0 ? <Vacio>No hay raciones registradas en este mes.</Vacio> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-slate-500"><tr><th className="py-1 text-left">Fecha</th><th className="text-right">Servidas</th><th className="text-right">Gratuitas</th></tr></thead>
                  <tbody>
                    {datos.porDia.map((d) => (
                      <tr key={d.fecha} className="border-t border-slate-100">
                        <td className="py-1.5">{fechaCorta(d.fecha)}</td><td className="text-right font-bold">{d.servidas}</td><td className="text-right">{d.gratuitas}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="hidden pt-10 text-sm print:block">_____________________________<br />Firma de la presidenta del comedor</p>
        </div>
      )}
    </div>
  );
}
