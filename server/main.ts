import express from "express";
import type { DesignInput } from "../shared/design.js";
import { defaultWatch } from "../shared/watch.js";

const app = express();
app.use(express.json());

const draft: DesignInput = { name: "Draft", config: defaultWatch() };

app.get("/api/demo", (_request, response) => {
  response.json(draft);
});

app.listen(3000, "127.0.0.1");
