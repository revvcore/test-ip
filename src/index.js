import { createApp } from "./app.js";

const port = Number(process.env.PORT) || 3099;
const app = createApp();

app.listen(port, () => {
  console.log(`test-ip listening on http://localhost:${port}`);
});
