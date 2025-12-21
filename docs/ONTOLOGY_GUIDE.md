# Leitfaden: Eigene Ontologien definieren & integrieren

Dieses Dokument beschreibt den Prozess der Erstellung, Veröffentlichung und Verknüpfung von fachspezifischen Ontologien innerhalb des ShaclGui2-Ökosystems.

---

## 1. Definition einer eigenen Ontologie (Turtle)

Eine Ontologie wird im Turtle-Format (`.ttl`) erstellt. Sie dient als die "Single Source of Truth" für fachliche Begriffe.

### Grundgerüst
```turtle
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .
@prefix inge: <https://bamf.bund.de/inge/ns#> .

# Metadaten der Ontologie
inge: a owl:Ontology ;
    rdfs:label "BAMF INGE Ontologie" ;
    rdfs:comment "Basis-Vokabular für Integrationskurse." .

# Klasse definieren
inge:IntegrationCourse a owl:Class ;
    rdfs:label "Integrationskurs"@de ;
    rdfs:comment "Fachliche Beschreibung des Kurses..." ;
    rdfs:isDefinedBy <http://localhost:8000/static/bamf_ont.html> . # Link zur Doku

# Eigenschaft (Property) definieren
inge:registrationNumber a owl:DatatypeProperty ;
    rdfs:label "Anmeldenummer"@de ;
    rdfs:comment "BAMF-interne Identifikationsnummer." ;
    rdfs:domain inge:IntegrationCourse ; # Gehört zu dieser Klasse
    rdfs:range xsd:string ;               # Erwartet einen Text
    rdfs:isDefinedBy <http://localhost:8000/static/bamf_ont.html> .
```

---

## 2. Hosting & Veröffentlichung

Damit die GUI die Ontologie nutzen kann, muss sie sowohl maschinenlesbar als auch menschlich lesbar verfügbar sein.

### Maschinenlesbar (RDF/Turtle)
Speichere die `.ttl`-Datei im Verzeichnis `backend/static/`. Das Backend liefert diese Datei automatisch unter `http://localhost:8000/static/meine_ont.ttl` aus.

### Menschlich lesbar (HTML Dokumentation)
Erstelle eine entsprechende HTML-Datei (z. B. `bamf_ont.html`) im selben Verzeichnis. Diese sollte:
1. Die Begriffe übersichtlich darstellen.
2. In der Ontologie via `rdfs:isDefinedBy` verlinkt sein.
Dies ermöglicht dem **Semantic Inspector** der GUI, Nutzer direkt zur fachlichen Dokumentation zu führen.

---

## 3. Integration in SHACL

In der SHACL-Datei werden die Begriffe der Ontologie verwendet, um das Formular aufzubauen.

### Referenzierung
Du musst lediglich denselben URI/Namespace verwenden wie in der Ontologie:

```turtle
@prefix inge: <https://bamf.bund.de/inge/ns#> .

ex:MeinShape a sh:NodeShape ;
    sh:targetClass inge:IntegrationCourse ;
    sh:property [
        sh:path inge:registrationNumber ; # Verweis auf die Ontologie-Property
        sh:datatype xsd:string ;
    ] .
```

### Automatische Auflösung (Smart Hub)
Dank des **Semantic Hub** im Backend musst du Labels und Beschreibungen **nicht** in SHACL wiederholen. Das Backend erkennt den Namespace `inge:` und mischt die Informationen aus der `static/bamf_ont.ttl` automatisch beim Parsen hinzu.

---

## 4. Einbindung externer Ontologien

Das System ist darauf ausgelegt, lokale Begriffe mit weltweiten Standards zu mischen.

### Strategie: "Mix & Match"
Anstatt "Vorname" neu zu definieren, nutze bestehende Vokabulare:

1. **Präfixe definieren**:
   ```turtle
   @prefix schema: <http://schema.org/> .
   @prefix foaf: <http://xmlns.com/foaf/0.1/> .
   ```
2. **Begriffe mischen**:
   In deinem SHACL-Shape nutzt du für die Personendaten `foaf:givenName` und für fachspezifische Daten `inge:registrationNumber`.

### Live-Resolving
Wenn du eine externe URI (z. B. `schema:email`) nutzt, die weder lokal noch in deiner Behörden-Ontologie definiert ist, versucht das Backend diese **live aus dem Internet** nachzuladen. Du erhältst also automatisch offizielle Beschreibungen von `schema.org`, ohne eine einzige Zeile Doku schreiben zu müssen.

---

## Zusammenfassung der Kette
1. **Ontologie (`.ttl`)**: Fachliche Definition (+ Link zur HTML-Doku).
2. **Hosting**: Dateien in `backend/static/` ablegen.
3. **SHACL**: URIs verwenden. Labels werden automatisch "angesaugt".
4. **GUI**: Nutzer sieht perfekte Labels und kann per Klick zur Dokumentation springen.
