import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@/index.css"
import { Pitch } from "@/pitch/pitch"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Pitch />
  </StrictMode>,
)
