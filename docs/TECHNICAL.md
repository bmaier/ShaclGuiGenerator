# Technische Implementierung

Diese Dokumentation beschreibt die technischen Details der Implementierung, verwendeten Bibliotheken und die Projektstruktur.

## 1. Technologie-Stack

### Backend (Python/FastAPI)
- **FastAPI**: Asynchrones Web-Framework für die API-Endpunkte.
- **RDFLib**: Die Kern-Bibliothek zur Verarbeitung von RDF-Graphen, Namespaces und Turtle-Parsing.
- **PySHACL**: Implementierung des SHACL-Standards zur Validierung von Datengraphen.
- **PyLD**: JSON-LD Transformationen (Expansion, Compaction).
- **Requests**: Zum Nachladen externer Ontologien via HTTP.

### Frontend (React/Vite)
- **Vite**: Modernes Build-Tool für schnelle Entwicklungszyklen.
- **Tailwind CSS**: Utility-first CSS Framework für das responsive "Premium"-Design.
- **Framer Motion**: Animations-Engine für flüssige Übergänge (Sidebars, Formular-Einblendungen).
- **Lucide React**: Konsistentes Set an UI-Icons.

---

## 2. Komponenten-Struktur (Frontend)

- **`App.jsx`**: Zentrales Statusmanagement (Formulardaten, geladene Shapes, Sidebar-Breiten).
- **`DynamicForm.jsx`**: Orchestriert das Rendern der Formulargruppen und Felder.
- **`SmartField.jsx`**: Die atomare Komponente für Eingabefelder. Sie entscheidet anhand der SHACL-Metadaten über den Input-Typ.
- **`SemanticSidebar.jsx`**: Zeigt den semantischen Kontext (Linked Data) des aktuell fokussierten Feldes an.
- **`SemanticInspector.jsx`**: Ein detailliertes Analyse-Tool, das alle technischen SHACL-Informationen eines Feldes offenlegt.

---

## 3. Verzeichnisstruktur

```text
/
├── backend/
│   ├── main.py          # Zentraler API-Server & Resolving-Logik
│   ├── static/          # Lokale Ontologien (bamf_ont.ttl) & Doku
│   ├── examples/        # SHACL-Vorlagen (Employee.ttl, BAMF_Inge.ttl, etc.)
│   └── requirements.txt # Python Abhängigkeiten
├── frontend/
│   ├── src/
│   │   ├── components/  # React Komponenten
│   │   └── App.jsx      # Hauptanwendung
│   └── tailwind.config.js
└── start.sh             # Automatisches Setup- & Start-Skript
```

---

## 4. API Endpunkte

| Methode | Pfad | Beschreibung |
| :--- | :--- | :--- |
| `POST` | `/api/parse-shape` | Transformiert Turtle-SHACL in ein UI-Struktur-JSON. Unterstützt `remote_resolve`. |
| `POST` | `/api/validate` | Validiert Daten gegen ein Shape mittels PySHACL. |
| `POST` | `/api/serialize` | Konvertiert Eingaben in verschiedene RDF-Formate. |
| `GET` | `/static/*` | Dient zum Abruf der lokalen Ontologien und Dokumentation. |

---

## 5. Besonderheiten der Implementierung

### Resizable Layout
Die Sidebars nutzen `framer-motion` für die Breite. Ein `onMouseDown`-Handler auf den Trennlinien (`Drag Handles`) berechnet den Prozentsatz der Bildschirmbreite (`vw`) und speichert diesen im State, wodurch ein stufenloses Resizing bei gleichzeitig flüssiger Performance ermöglicht wird.

### i18n Handling
Das Backend nutzt eine Hilfsfunktion `get_best_literal`, die eine Prioritätsliste abarbeitet:
1. Treffer in der gewählten Sprache (`lang`).
2. Treffer ohne Sprach-Tag.
3. Treffer in Englisch (`en`).
4. Erster verfügbarer Treffer.
Dies garantiert, dass die GUI niemals "leer" bleibt, selbst wenn die Übersetzung unvollständig ist.

### 6. Semantic Hub & Remote Resolve

Das System verfolgt eine dreistufige Strategie zur Metadaten-Auflösung:
1. **Lokal**: Definitionen direkt im SHACL-Shape.
2. **Regional**: Automatische Einbindung der lokalen BAMF-Ontologie (`bamf_ont.ttl`).
3. **Global**: Live-Abfrage externer URIs (z.B. Schema.org).

Über den **Remote Resolve** Toggle kann die dritte Stufe deaktiviert werden. In diesem Fall greift eine **Smart Fallback Strategie**, die aus technischen URIs (z.B. `birthDate`) automatisch lesbare Namen ("Birth Date") generiert, um die Benutzerfreundlichkeit ohne Performance-Einbußen zu erhalten.

