import { createRoot } from "react-dom/client";

import HomeRoute from "./routes/_index";
import ExploreRoute from "./routes/explore";

const page = window.location.pathname === "/explore" ? <ExploreRoute /> : <HomeRoute />;

createRoot(document.getElementById("root")!).render(page);
