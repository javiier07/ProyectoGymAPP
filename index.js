require('dotenv').config();
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/database');

//CONS DE RUTAS
const usuarioRoutes = require('./routes/usuarioRoutes');
const asistenciaRoutes = require('./routes/asistenciaRoutes');
const comidaRoutes = require('./routes/comidaRoutes');
const registroComidaRoutes = require('./routes/registroComidaRoutes');

//----------------------------------------------------------------------//

const app = express();
const PORT = process.env.PORT || 3000;

conectarDB();

app.use(cors());
app.use(express.json());

//RUTAS APP.
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/asistencias', asistenciaRoutes);
app.use('/api/comidas', comidaRoutes);
app.use('/api/registros-comida', registroComidaRoutes);

//----------------------------------------------------------------------//

app.listen(PORT, () => {
  console.log(`Servidor ejecutandose en puerto ${PORT}`);
});