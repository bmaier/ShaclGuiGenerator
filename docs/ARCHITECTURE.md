# Logische Architektur & Strategien

Dieses Dokument beschreibt die konzeptionelle Herangehensweise, wie das System semantische Daten in eine interaktive Benutzeroberfläche transformiert.

## 1. GUI-Generierungsstrategie

Die Oberfläche wird nicht statisch programmiert, sondern zur Laufzeit aus einem RDF-Graphen ("Shape") abgeleitet.

### Widget-Anordnung & Layout
Das Layout folgt einer hierarchischen Struktur, die über SHACL-Eigenschaften gesteuert wird:
- **Gruppierung (`sh:group`)**: Felder werden in logische Boxen (`sh:PropertyGroup`) zusammengefasst.
- **Reihenfolge (`sh:order`)**: Jedes Feld und jede Gruppe besitzt ein numerisches Gewicht, das die vertikale Abfolge bestimmt.
- **Spalten-Logik (`ex:numCols`)**: Über eine benutzerdefinierte Eigenschaft wird gesteuert, ob eine Gruppe ein- oder zweispaltig (Grid) dargestellt wird.
- **Verschachtelung (`sh:node`)**: Komplexe Objekte (z. B. eine Adresse in einer Person) werden als rekursive Unterformulare gerendert.

### Widget-Wahl
Der Datentyp oder technischer Editor bestimmt das UI-Element:
- `xsd:string` -> Text-Input
- `xsd:boolean` -> Checkbox / Toggle
- `xsd:date` -> Date-Picker mit Formatmaske
- `dash:TextAreaEditor` -> Mehrzeiliges Textfeld

---

## 2. Mehrstufiges Semantic Resolving

Eine zentrale Stärke des Systems ist das Finden von Metadaten (Labels, Beschreibungen), auch wenn diese nicht im SHACL-Shape definiert sind. Das System folgt einer **Kaskaden-Strategie**:

1.  **Stufe 1: Lokal (Explicit SHACL)**
    Prüfung auf `sh:name` oder `sh:description` direkt an der Property-Shape.
2.  **Stufe 2: Regional (BAMF Semantic Hub)**
    Wenn ein URI den Namespace `https://bamf.bund.de/inge/ns#` nutzt, lädt das Backend automatisch die zentrale lokale Ontologie (`bamf_ont.ttl`) hinzu, um globale Behördenvorgaben aufzulösen.
3.  **Stufe 3: Global (Live Linked Data)**
    Ist der Begriff unbekannt (z. B. `schema.org/email`), führt das Backend einen Live-HTTP-Request aus, um die RDF-Definition direkt vom Urheber (z. B. W3C oder Schema.org) zu beziehen.

---

## 3. Serialisierungs-Strategie

Die Benutzereingaben werden nicht als flacher JSON-Text gespeichert, sondern als **Graph**:
- **Echtzeit-Mapping**: Jede Feldänderung aktualisiert einen internen RDF-Graphen.
- **Format-Vielfalt**: Der Graph kann jederzeit in JSON-LD (Compact/Expanded/Flattened), Turtle oder N-Triples exportiert werden.
- **Integrität**: Die Serialisierung stellt sicher, dass Datentypen (z.B. `@type: xsd:integer`) korrekt beibehalten werden, um die maschinelle Weiterverarbeitung zu garantieren.

---

## 4. Validierungskonzept

Die Validierung erfolgt zweistufig:
1.  **Client-seitig**: Einfache Syntax-Checks (z. B. "Ist dies ein Datum?").
2.  **Server-seitig (Vollständig)**: Der gesamte generierte Datengraph wird gegen die SHACL-Constraints geprüft. Dies inkludiert komplexe Logiken wie Kardinalitäten (`sh:minCount`), Patterns (`sh:pattern`) oder logische Verknüpfungen.
