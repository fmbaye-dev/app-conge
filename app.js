const express = require("express");
const mysql = require("mysql2");
// TODO: Créer l'application Express
const app = express();

app.use(express.urlencoded({ extended: true }));
app.set("view engine", "ejs");

// TODO: Créer la connexion MySQL
const connection = mysql.createConnection({
  host: "localhost",
  user: "fmbaye_dev",
  password: "GAYA_linux@2005",
  database: "appConge",
});

connection.connect((err) => {
  if (err) throw err;
  console.log("Connection a la base de données réussi");

  connection.query(
    `create table if not exists conge (
        id int auto_increment primary key,
        employee_code varchar(50),
        employee_name varchar(100),
        start_date date,
        end_date date,
        motif varchar (255),
        status varchar (30))`,
    (err, resultat) => {
      if (err) throw err;
      console.log("table crée avec succés");
    },
  );
});

app.get("/conges", (req, res) => {
  // TODO: récupérer employee code, SELECT, afficher demandes. ejs
  const employee_code = req.query.employee_code;

  if (employee_code) {
    connection.query(
      "select * from conge where employee_code = ?",
      [employee_code],
      (err, results) => {
        if (err) throw err;
        res.render("demandes", { demandes: results });
      },
    );
    return;
  } else {
    connection.query("select * from conge", (err, results) => {
      if (err) throw err;
      res.render("demandes", { demandes: results });
    });
    return;
  }
});

function formatDateForInput(date) {
  if (!date) return "";
  return new Date(date).toISOString().split("T")[0];
}

// GET /conges/new
app.get("/conges/new", (req, res) => {
  // TODO: Afficher le formulaire
  res.render("form", { demande: null, errors: [] });
});

// POST /conges
app.post("/conges", (req, res) => {
  // TODO: récupérer données, valider dates, insérer (EN_ATTENTE)
  const { employee_name, employee_code, start_date, end_date, motif } =
    req.body;

      const start_date_formatted = formatDateForInput(start_date);
      const end_date_formatted = formatDateForInput(end_date);

  if (!employee_name || !employee_code || !start_date || !end_date || !motif) {
    res.render("form.ejs", {
      demande: req.body,
      errors: ["Tous les champs sont obligatoires"],
    });
  }
  if (new Date(start_date) >= new Date(end_date)) {
    res.render("form.ejs", {
      demande: req.body,
      errors: ["la date de début doit être antérieure à la date de fin"],
    });
  }

  const diffInDays =
    (new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24);
  if (diffInDays > 30) {
    res.render("form.ejs", {
      demande: req.body,
      errors: ["la durée maximale est de 30 jours"],
    });
  }

  connection.query(
    "insert into conge (employee_name, employee_code, start_date, end_date, motif, status) values (?, ?, ?, ?, ?, 'EN_ATTENTE')",
    [
      employee_name,
      employee_code,
      start_date_formatted,
      end_date_formatted,
      motif,
    ],
    (err, result) => {
      if (err) throw err;
      res.redirect("/conges");
    },
  );
});

// GET /conges/:id/edit
app.get("/conges/:id/edit", (req, res) => {
  // TODO: vérifier existence, vérifier status EN ATTENTE
  const id = req.params.id;
  connection.query(
    "select * from conge where id = ? ",
    [id],
    (err, results) => {
      if (err) throw err;
      if (results.length === 0) {
        res.render("form", {
          demande: null,
          errors: ["Demande de congé non trouvée"],
        });
      }

      const demande = results[0];
      if (demande.status !== "EN_ATTENTE") {
        res.render("form", {
          demande: null,
          errors: ["Seules les demandes en attente peuvent être modifiées"],
        });
      }
      demande.start_date = formatDateForInput(demande.start_date);
      demande.end_date = formatDateForInput(demande.end_date);

      res.render("form", { demande: demande, errors: [] });
    },
  );
});

// POST /conges/:id
app.post("/conges/:id", (req, res) => {
  // TODO: mise à jour si EN_ATTENTE
  const id = req.params.id;
  const { employee_name, employee_code, start_date, end_date, motif } =
    req.body;

  connection.query(
    `update conge set employee_name = ?, employee_code = ?, start_date = ?, end_date = ?, motif = ? where id = ? and status = 'EN_ATTENTE'`,
    [employee_name, employee_code, start_date, end_date, motif, id],
    (err, result) => {
      if (err) throw err;
      res.redirect("/conges");
    },
  );
});

// POST /conges/:id/delete
app.post("/conges/:id/delete", (req, res) => {
  // TODO: suppression si EN_ATTENTE
  const id = req.params.id;
  connection.query(
    "delete from conge where id = ? and status = 'EN_ATTENTE'",
    [id],
    (err, result) => {
      if (err) throw err;
      res.redirect("/conges");
    },
  );
});

// TODO: Démarrer le serveur sur le port 3000
app.listen(3000, () => {
  console.log("Le server écouter sur le port 3000");
});
