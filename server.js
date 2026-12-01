const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'libros.json');

// ---------- Fuente de datos ----------
function leerLibros() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function guardarLibros(libros) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(libros, null, 2));
}

// ---------- Middlewares básicos ----------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logger personalizado: fecha, método y ruta
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ---------- Endpoints ----------

// GET / -> bienvenida
app.get('/', (req, res) => {
  res.json({ mensaje: 'API de libros funcionando correctamente' });
});

// GET /libros -> lista completa
app.get('/libros', (req, res) => {
  res.json(leerLibros());
});

// GET /libros/buscar?categoria=&precioMax=&titulo=  (Query Parameters)
// IMPORTANTE: va antes de /libros/:id para que "buscar" no se tome como un id
app.get('/libros/buscar', (req, res) => {
  const { categoria, precioMax, titulo } = req.query;
  let resultado = leerLibros();

  if (categoria) {
    resultado = resultado.filter(
      (l) => l.categoria.toLowerCase() === categoria.toLowerCase()
    );
  }
  if (precioMax) {
    const max = Number(precioMax);
    if (Number.isNaN(max)) {
      return res.status(400).json({ error: 'precioMax debe ser un número' });
    }
    resultado = resultado.filter((l) => l.precio <= max);
  }
  if (titulo) {
    resultado = resultado.filter((l) =>
      l.titulo.toLowerCase().includes(titulo.toLowerCase())
    );
  }

  res.json(resultado);
});

// GET /libros/:id  (Route Parameters)
app.get('/libros/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const libro = leerLibros().find((l) => l.id === id);

  if (!libro) {
    return res.status(404).json({ error: `No existe un libro con id ${req.params.id}` });
  }
  res.json(libro);
});

// POST /libros  (Lectura de Body)
app.post('/libros', (req, res) => {
  console.log('Objeto recibido:', req.body);

  const { titulo, categoria, precio, stock } = req.body;

  if (!titulo || !categoria || precio === undefined) {
    return res.status(400).json({
      error: 'Faltan datos obligatorios: titulo, categoria y precio'
    });
  }

  const libros = leerLibros();
  const nuevoId = libros.length ? Math.max(...libros.map((l) => l.id)) + 1 : 1;

  const nuevoLibro = {
    id: nuevoId,
    titulo,
    categoria,
    precio: Number(precio),
    stock: stock !== undefined ? Number(stock) : 0
  };

  libros.push(nuevoLibro);
  guardarLibros(libros);

  res.status(201).json({ mensaje: 'Libro creado con éxito', libro: nuevoLibro });
});

// ---------- Ruta no encontrada (siempre al final) ----------
app.use((req, res) => {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.url}` });
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
