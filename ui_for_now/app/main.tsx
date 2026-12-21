import { createRoot } from "react-dom/client";

import HomeRoute from "./routes/_index";
import ProgramRoute from "./routes/program";
import "./global.css";

const page = window.location.pathname === "/program" ? <ProgramRoute /> : <HomeRoute />;

createRoot(document.getElementById("root")!).render(page);
