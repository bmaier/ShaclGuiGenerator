# Dynamic Semantic Web-UI (ShaclGui2)

Ein hochflexibler, metadatengetriebener Formular-Generator basierend auf **SHACL (Shapes Constraint Language)**. Dieses System ermöglicht es, komplexe Weboberflächen direkt aus semantischen Definitionen zu generieren, wobei externe Ontologien und Standards nahtlos integriert werden.

Der Formular-Generator ist eher als Demo-System gedacht und dient der Veranschaulichung der Möglichkeiten der Semantic Web Technologien unter  Verwendung von Ontologien und Shacl zur semantisch präzisen Strukturierung von Daten. Die Software ist nicht für den produktiven Einsatz gedacht. Die darin Ideen können können für eigene Anwendungen verwendet werden, insbesodere im Bereich der öffentlichen Verwaltung und im Rahmen der Digitalisierung von Formularen oder erstellen von strukturbasierten Aktenverwaltungssystemen.

Durch Nutzung  der EU- und international anerkannten Ontologien kann eine interoperable Datenverarbeitung über Länder, Behörden und Systeme laut EU Interoperabilitätserforderungen erst effizient umgesetzt werden.   

## 🚀 Quick Start

### Voraussetzungen
- Python 3.9+
- Node.js 16+
- Eine aktive Internetverbindung (für das Live-Resolving externer Ontologien)

### Starten der Anwendung
Das Projekt verfügt über ein zentrales Start-Skript, das sowohl das Backend als auch das Frontend initialisiert, Abhängigkeiten installiert und die Server startet.

```bash
chmod +x start.sh
./start.sh
```

- **Frontend:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:8000](http://localhost:8000)
- **Ontologie-Dokumentation:** [http://localhost:8000/static/bamf_ont.html](http://localhost:8000/static/bamf_ont.html)

## 📖 Dokumentation

Die Dokumentation ist in drei Hauptbereiche unterteilt:

1.  **[Logische Architektur](./docs/ARCHITECTURE.md)**: Erklärt die Strategien zur GUI-Generierung, das mehrstufige Resolving-Verfahren und die Layout-Logik.
2.  **[Ontologie-Leitfaden](./docs/ONTOLOGY_GUIDE.md)**: Anleitung zur Definition, zum Hosting und zur Integration eigener Ontologien.
3.  **[Technische Implementierung](./docs/TECHNICAL.md)**: Details zu den verwendeten Frameworks, der Projektstruktur und den Schnittstellen.

## ✨ Kernfunktionen

- **Automatisches UI-Rendering**: Generierung von Formularen aus SHACL-Dateien (Turtle).
- **3-Stufen Semantic Resolve**: Intelligentes Nachladen von Beschreibungen aus lokalen Dateien, internen Hubs oder dem Live-Web (Linked Data).
- **Mehrsprachigkeit (i18n)**: Volle Unterstützung für Deutsch und Englisch auf Basis von RDF-Sprachtags (`@de`, `@en`).
- **Validierung**: Live-Validierung der Eingaben gegen die SHACL-Constraints mittels `pyshacl`.
- **Flexible Sidebars**: Resizable und collapsible Sidebars für maximale Übersicht zwischen Editor, Formular und semantischem Kontext.

## Referenzen

- [SHACL](https://www.w3.org/TR/shacl/)
- [RDF](https://www.w3.org/TR/rdf11-concepts/)
- [Python](https://www.python.org/)
- [Node.js](https://nodejs.org/)
- [React](https://reactjs.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite](https://vite.dev/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [Uvicorn](https://www.uvicorn.org/)
- [Pyshacl](https://github.com/RDFLib/pyshacl)
- [PyLD](https://github.com/RDFLib/pyld)
- [Python-Multipart](https://github.com/psf/multipart)
- [Python-Requests](https://github.com/psf/requests)
- [Python-Jsonpath-Rw](https://github.com/mrsmth/jsonpath-rw)
- [Alternative Shacl GUI Demo](https://ulb-darmstadt.github.io/shacl-form/#try-your-own)
