import dotenv from "dotenv";
dotenv.config();

import app from "./app";

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;

app.listen(PORT, () => {
  console.log(`Mini ERP+CRM backend running on http://localhost:${PORT}`);
});
