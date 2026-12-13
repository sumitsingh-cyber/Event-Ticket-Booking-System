import { app } from "./app.js";
import express from "express";
app.use(express.static("dist"));
app.listen(
  Number(process.env.PORT || 4000),
  process.env.HOST || "127.0.0.1",
  () => console.log("Gatherly ready"),
);
