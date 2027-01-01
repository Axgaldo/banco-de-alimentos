import { HashRouter, Route, Routes, useLocation, type Location } from 'react-router-dom';
import { Layout } from './componentes/Layout';
import { EnModal, RutaProtegida, RutaSoloAdministrador } from './componentes/navegacion';
import { firebaseConfigurado } from './firebase/config';
import { ProveedorDatos } from './contextos/DatosContexto';
import { ProveedorSesion } from './contextos/SesionContexto';
import { ProveedorTema } from './contextos/TemaContexto';
import { ActividadFicha } from './paginas/ActividadFicha';
import { ActividadFormulario } from './paginas/ActividadFormulario';
import { Actividades } from './paginas/Actividades';
import { ConfiguracionPendiente } from './paginas/ConfiguracionPendiente';
import { Entrar } from './paginas/Entrar';
import { Inicio } from './paginas/Inicio';
import { Legal } from './paginas/Legal';
import { NoEncontrado } from './paginas/NoEncontrado';
import { Usuarios } from './paginas/Usuarios';
import { VoluntarioFicha } from './paginas/VoluntarioFicha';
import { VoluntarioFormulario } from './paginas/VoluntarioFormulario';
import { Voluntarios } from './paginas/Voluntarios';

interface EstadoConFondo {
  fondo?: Location;
}

/** Pantallas que se muestran como modal sobre la pantalla anterior. */
function RutasModales() {
  return (
    <Routes>
      <Route
        path="/actividades/nueva"
        element={
          <RutaProtegida>
            <EnModal>
              <ActividadFormulario />
            </EnModal>
          </RutaProtegida>
        }
      />
      <Route
        path="/actividades/:id"
        element={
          <EnModal>
            <ActividadFicha />
          </EnModal>
        }
      />
      <Route
        path="/actividades/:id/editar"
        element={
          <RutaProtegida>
            <EnModal>
              <ActividadFormulario />
            </EnModal>
          </RutaProtegida>
        }
      />
      <Route
        path="/voluntarios/nuevo"
        element={
          <RutaProtegida>
            <EnModal>
              <VoluntarioFormulario />
            </EnModal>
          </RutaProtegida>
        }
      />
      <Route
        path="/voluntarios/:id"
        element={
          <RutaProtegida>
            <EnModal>
              <VoluntarioFicha />
            </EnModal>
          </RutaProtegida>
        }
      />
      <Route
        path="/voluntarios/:id/editar"
        element={
          <RutaProtegida>
            <EnModal>
              <VoluntarioFormulario />
            </EnModal>
          </RutaProtegida>
        }
      />
    </Routes>
  );
}

/** Pantallas de página completa (también sirven de fondo cuando hay un modal abierto). */
function RutasBase({ location }: { location?: Location }) {
  return (
    <Routes location={location}>
      <Route element={<Layout />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/actividades" element={<Actividades />} />
        <Route
          path="/actividades/nueva"
          element={
            <RutaProtegida>
              <ActividadFormulario />
            </RutaProtegida>
          }
        />
        <Route path="/actividades/:id" element={<ActividadFicha />} />
        <Route
          path="/actividades/:id/editar"
          element={
            <RutaProtegida>
              <ActividadFormulario />
            </RutaProtegida>
          }
        />
        <Route
          path="/voluntarios"
          element={
            <RutaProtegida>
              <Voluntarios />
            </RutaProtegida>
          }
        />
        <Route
          path="/voluntarios/nuevo"
          element={
            <RutaProtegida>
              <VoluntarioFormulario />
            </RutaProtegida>
          }
        />
        <Route
          path="/voluntarios/:id"
          element={
            <RutaProtegida>
              <VoluntarioFicha />
            </RutaProtegida>
          }
        />
        <Route
          path="/voluntarios/:id/editar"
          element={
            <RutaProtegida>
              <VoluntarioFormulario />
            </RutaProtegida>
          }
        />
        <Route
          path="/usuarios"
          element={
            <RutaSoloAdministrador>
              <Usuarios />
            </RutaSoloAdministrador>
          }
        />
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/legal/:documento" element={<Legal />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}

function Rutas() {
  const location = useLocation();
  const estado = location.state as EstadoConFondo | null;
  const fondo = estado?.fondo;

  if (fondo) {
    return (
      <>
        <RutasBase key={fondo.key} location={fondo} />
        <RutasModales />
      </>
    );
  }
  return <RutasBase />;
}

export default function App() {
  if (!firebaseConfigurado) {
    return (
      <ProveedorTema>
        <ConfiguracionPendiente />
      </ProveedorTema>
    );
  }
  return (
    <HashRouter>
      <ProveedorTema>
        <ProveedorSesion>
          <ProveedorDatos>
            <Rutas />
          </ProveedorDatos>
        </ProveedorSesion>
      </ProveedorTema>
    </HashRouter>
  );
}
