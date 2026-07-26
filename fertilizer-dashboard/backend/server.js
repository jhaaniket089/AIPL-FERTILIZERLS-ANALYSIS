const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/meta", require("./routes/meta"));
app.use("/api/prices", require("./routes/prices"));
app.use("/api/trade", require("./routes/trade"));
app.use("/api/upload", require("./routes/upload"));
app.use("/api/fx", require("./routes/fx"));

// Serve the frontend (public/) as static files
app.use(express.static(path.join(__dirname, "public")));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Fertilizer dashboard API + frontend running at http://localhost:${PORT}`);
});
