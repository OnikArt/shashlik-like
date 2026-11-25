import { createRoot } from "react-dom/client";
import { Preview } from "../src/design-system/Preview";
import photo from "./pork-neck.jpg";

createRoot(document.getElementById("root")!).render(<Preview photo={photo} />);
