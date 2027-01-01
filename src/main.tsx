import React from "react";
import {createRoot} from "react-dom/client";
import {Daybook} from "./daybook";
createRoot(document.getElementById("root")!).render(<Daybook storageMode="local"/>);
