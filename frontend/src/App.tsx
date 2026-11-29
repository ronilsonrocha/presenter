import { PresenterWorkspace } from './pages/PresenterWorkspace';

/**
 * Componente raiz da aplicação.
 * Mantido enxuto para facilitar a futura introdução de rotas (/controle, /projetor, /login).
 */
export function App() {
  return <PresenterWorkspace />;
}

export default App;
