import { Toaster } from "react-hot-toast";
import AppRoutes from "./routes/AppRoutes";
import ImpersonationManager from "./components/impersonation/ImpersonationManager";
import ImpersonationBanner from "./components/impersonation/ImpersonationBanner";

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <ImpersonationManager />
      <ImpersonationBanner />
      <AppRoutes />
    </>
  );
}

export default App;