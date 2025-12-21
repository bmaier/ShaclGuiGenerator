from fastapi import FastAPI, HTTPException, Body
from typing import Any, List
import requests
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
from rdflib import Graph, Namespace, SH, RDF, RDFS, URIRef, Literal, BNode
import uvicorn
import json

app = FastAPI()

# CORS erlauben
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static Files (für Ontologie-Veröffentlichung)
static_dir = os.path.join(os.path.dirname(__file__), "static")
if not os.path.exists(static_dir):
    os.makedirs(static_dir)
app.mount("/static", StaticFiles(directory=static_dir), name="static")

EX = Namespace("http://example.org/salvador/gui/")
SCHEMA = Namespace("http://schema.org/")
XSD = Namespace("http://www.w3.org/2001/XMLSchema#")
DASH = Namespace("http://datashapes.org/dash#")
FOAF = Namespace("http://xmlns.com/foaf/0.1/")

# Einfacher In-Memory Cache / "Smart Hub" für externe Begriffe
EXTERNAL_VOCAB_CACHE = {
    str(SCHEMA.email): {
        "label": {"de": "E-Mail-Adresse", "en": "Email Address"},
        "comment": {"de": "Die offizielle elektronische Postanschrift der Person.", "en": "The person's official email address."},
        "isDefinedBy": "https://schema.org/email"
    },
    str(FOAF.givenName): {
        "label": {"de": "Vorname", "en": "Given Name"},
        "comment": {"de": "Der Vorname gemäß Ausweisdokument.", "en": "The given name as per identification document."},
        "isDefinedBy": "http://xmlns.com/foaf/0.1/"
    },
    str(FOAF.familyName): {
        "label": {"de": "Nachname", "en": "Family Name"},
        "comment": {"de": "Der offizielle Nachname.", "en": "The official family name."},
        "isDefinedBy": "http://xmlns.com/foaf/0.1/"
    },
    str(SCHEMA.nationality): {
        "label": {"de": "Staatsangehörigkeit", "en": "Nationality"},
        "comment": {"de": "Die Staatsangehörigkeit der Person.", "en": "The person's nationality."},
        "isDefinedBy": "https://schema.org/nationality"
    },
    "http://data.europa.eu/m8g/spatial": {
        "label": {"de": "Räumliche Abdeckung", "en": "Spatial Coverage"},
        "comment": {"de": "Der geografische Bereich, auf den sich der Dienst bezieht.", "en": "The geographical area covered by the service."},
        "isDefinedBy": "http://data.europa.eu/m8g/spatial"
    },
    "http://data.europa.eu/m8g/sector": {
        "label": {"de": "Sektor", "en": "Sector"},
        "comment": {"de": "Der Wirtschaftszweig, dem der Dienst zugeordnet ist.", "en": "The industry sector the service belongs to."},
        "isDefinedBy": "http://data.europa.eu/m8g/sector"
    },
    "http://www.w3.org/ns/locn#postCode": {
        "label": {"de": "Postleitzahl", "en": "Post Code"},
        "comment": {"de": "Die Postleitzahl einer Adresse.", "en": "The post code of an address."},
        "isDefinedBy": "http://www.w3.org/ns/locn#"
    }
}

# Verhindert wiederholte Timeouts für nicht erreichbare Server während der Laufzeit
FAILED_RESOLVE_CACHE = set()

def resolve_external_terms(g: Graph, remote_resolve: bool = True):
    """Sucht nach URIs im Graph, die Labels benötigen, und ergänzt sie aus dem Cache oder Internet."""
    # Wir sammeln die relevanten Pfade, um nicht während der Iteration den Graphen zu ändern
    paths = set()
    for s, p, o in g:
        if p == SH.path and isinstance(o, URIRef):
            paths.add(o)
    
    for o in paths:
        uri_str = str(o)
        
        # 1. Skip non-http/internal or already failed
        if not uri_str.startswith("http"): continue
        if "example.org" in uri_str: continue
        if uri_str in FAILED_RESOLVE_CACHE: continue

        # 2. Check Local Cache
        if uri_str in EXTERNAL_VOCAB_CACHE:
            # ... (Rest der Logik bleibt gleich)
            data = EXTERNAL_VOCAB_CACHE[uri_str]
            if not list(g.objects(o, RDFS.label)):
                for lang, val in data["label"].items():
                    g.add((o, RDFS.label, Literal(val, lang=lang)))
            if not list(g.objects(o, RDFS.comment)):
                for lang, val in data["comment"].items():
                    g.add((o, RDFS.comment, Literal(val, lang=lang)))
            if not list(g.objects(o, RDFS.isDefinedBy)):
                g.add((o, RDFS.isDefinedBy, URIRef(data["isDefinedBy"])))
            continue

        if not list(g.objects(o, RDFS.label)):
            if not remote_resolve: continue # Überspringen, wenn Remote abgeschaltet ist
            
            try:
                # Schema.org und Co liefern oft JSON-LD oder Turtle
                headers = {"Accept": "text/turtle, application/ld+json, application/rdf+xml;q=0.9"}
                resp = requests.get(uri_str, headers=headers, timeout=1.5, allow_redirects=True)
                
                if resp.status_code == 200:
                    content = resp.text.strip()
                    
                    # Sicherheits-Check: Wenn es nach HTML aussieht, ignorieren wir es sofort
                    if content.lower().startswith("<!doctype html") or "<html" in content.lower()[:200]:
                        FAILED_RESOLVE_CACHE.add(uri_str)
                        continue

                    temp_g = Graph()
                    ctype = resp.headers.get("Content-Type", "").lower()
                    
                    # Versuche Formate in sinnvoller Reihenfolge
                    success = False
                    formats = ["turtle", "json-ld", "xml"]
                    if "json" in ctype: formats = ["json-ld", "turtle", "xml"]
                    elif "xml" in ctype: formats = ["xml", "turtle", "json-ld"]
                    
                    for f in formats:
                        try:
                            # Wir parsen in einen temporären Graph und prüfen, ob wirklich Triples drin sind
                            # Das verhindert, dass leere oder fehlparste HTML-Seiten als "Erfolg" gelten
                            temp_g.parse(data=content, format=f)
                            if len(temp_g) > 0:
                                success = True
                                break
                        except:
                            temp_g = Graph() # Zurücksetzen für nächsten Versuch
                            continue
                    
                    if success:
                        # Extrahiere hilfreiche Metadaten
                        found_meta = False
                        for p_ext, o_ext in temp_g.predicate_objects(o):
                            if p_ext in [RDFS.label, RDFS.comment, SCHEMA.description]:
                                g.add((o, p_ext, o_ext))
                                found_meta = True
                        
                        if found_meta:
                            if not list(g.objects(o, RDFS.isDefinedBy)):
                                g.add((o, RDFS.isDefinedBy, URIRef(uri_str)))
                        else:
                            # Wenn zwar RDF da war, aber keine Metadaten für diese URI, loggen wir es als Fehlschlag
                            FAILED_RESOLVE_CACHE.add(uri_str)
                    else:
                        FAILED_RESOLVE_CACHE.add(uri_str)
                else:
                    FAILED_RESOLVE_CACHE.add(uri_str)
            except Exception as e:
                # Still fail gracefully but remember failure to avoid future lags
                FAILED_RESOLVE_CACHE.add(uri_str)
                print(f"Resolving failed for {uri_str}: {type(e).__name__} (Added to negative cache)")

def get_best_literal(g, node, predicate, lang="de"):
    if not node: return None
    literals = list(g.objects(node, predicate))
    if not literals: return None
    
    # 1. Match preferred lang
    for lit in literals:
        if isinstance(lit, Literal) and lit.language == lang:
            return str(lit)
    # 2. Match no lang
    for lit in literals:
        if isinstance(lit, Literal) and not lit.language:
            return str(lit)
    # 3. Match English fallback
    for lit in literals:
        if isinstance(lit, Literal) and lit.language == "en":
            return str(lit)
    # 4. First available
    return str(literals[0])

def parse_graph_to_ui(g: Graph, lang: str = "de"):
    def parse_property(prop_node, current_graph):
        path = current_graph.value(prop_node, SH.path)
        
        # Name with i18n
        name = get_best_literal(current_graph, prop_node, SH.name, lang) or \
               get_best_literal(current_graph, path, RDFS.label, lang)
        
        # Description with i18n
        desc = get_best_literal(current_graph, prop_node, SH.description, lang)
        if not desc and path:
            desc = get_best_literal(current_graph, path, RDFS.comment, lang)
        
        order = current_graph.value(prop_node, SH.order)
        group = current_graph.value(prop_node, SH.group)
        
        dash_editor = current_graph.value(prop_node, DASH.editor)
        datatype = current_graph.value(prop_node, SH.datatype)
        min_count = current_graph.value(prop_node, SH.minCount)
        pattern = current_graph.value(prop_node, SH.pattern)
        node_shape = current_graph.value(prop_node, SH.node)
        
        input_type = "text"
        if dash_editor == DASH.TextAreaEditor:
            input_type = "textarea"
        elif dash_editor == DASH.DatePickerEditor or str(datatype).endswith("date"):
            input_type = "date"
        elif dash_editor == DASH.BooleanSelectEditor or str(datatype).endswith("boolean"):
            input_type = "checkbox"
        
        # Metadata extraction
        visible_if = None
        more_info = current_graph.value(prop_node, RDFS.isDefinedBy) or current_graph.value(path, RDFS.isDefinedBy)
        
        vis_node = current_graph.value(prop_node, EX.visibleIf)
        if vis_node:
            dep_field = current_graph.value(vis_node, EX.field)
            dep_value = current_graph.value(vis_node, EX.hasValue)
            visible_if = {
                "field": str(dep_field),
                "value": bool(dep_value) if dep_value.datatype == XSD.boolean else str(dep_value)
            }

        options = []
        or_list = current_graph.value(prop_node, SH["or"])
        if or_list:
            current = or_list
            while current != RDF.nil:
                item = current_graph.value(current, RDF.first)
                options.append(parse_property(item, current_graph))
                current = current_graph.value(current, RDF.rest)

        nested_fields = []
        node_shape_info = None
        if node_shape:
            nested_fields = get_fields_for_shape(node_shape, current_graph)
            node_label = get_best_literal(current_graph, node_shape, RDFS.label, lang) or \
                         get_best_literal(current_graph, node_shape, SH.name, lang)
            node_target_class = current_graph.value(node_shape, SH.targetClass)
            node_desc = get_best_literal(current_graph, node_shape, RDFS.comment, lang) or \
                        get_best_literal(current_graph, node_shape, SH.description, lang)
            node_shape_info = {
                "label": str(node_label) if node_label else None,
                "targetClass": str(node_target_class) if node_target_class else None,
                "description": str(node_desc) if node_desc else None
            }

        col_span = current_graph.value(prop_node, EX.colSpan)
        
        # Smarter Fallback for Name if not provided
        if not name:
            uri_str = str(path)
            local_name = uri_str.split("/")[-1].split("#")[-1]
            # CamelCase to Space separated (e.g. birthDate -> Birth Date)
            import re
            name = re.sub(r'([a-z])([A-Z])', r'\1 \2', local_name).title()

        return {
            "id": str(path) if path else str(prop_node),
            "name": name,
            "description": str(desc) if desc else "",
            "datatype": str(datatype) if datatype else None,
            "type": "group" if node_shape else "field",
            "inputType": "select" if options else input_type,
            "dashEditor": str(dash_editor) if dash_editor else None,
            "colSpan": int(col_span) if col_span else 1,
            "required": (min_count and int(min_count) > 0),
            "pattern": str(pattern) if pattern else None,
            "options": options,
            "nested": nested_fields,
            "nodeShape": node_shape_info,
            "group": str(group) if group else None,
            "order": float(order) if order else 999,
            "visibleIf": visible_if,
            "moreInfo": str(more_info) if more_info else None
        }

    def get_fields_for_shape(shape_uri, current_graph):
        fields = []
        for prop in current_graph.objects(shape_uri, SH.property):
            fields.append(parse_property(prop, current_graph))
        return sorted(fields, key=lambda x: x['order'])

    shapes_data = []
    for node_shape in g.subjects(RDF.type, SH.NodeShape):
        target_class = g.value(node_shape, SH.targetClass)
        fields = get_fields_for_shape(node_shape, g)
        
        groups = {}
        for f in fields:
            g_uri = f.get('group')
            if g_uri:
                g_ref = URIRef(g_uri)
                g_label = get_best_literal(g, g_ref, RDFS.label, lang) or "Allgemein"
                num_cols = g.value(g_ref, EX.numCols)
                
                if g_uri not in groups:
                    groups[g_uri] = {
                        "label": str(g_label), 
                        "numCols": int(num_cols) if num_cols else 1,
                        "fields": []
                    }
                groups[g_uri]["fields"].append(f)
            else:
                if "default" not in groups:
                    groups["default"] = {"label": "Allgemein", "numCols": 1, "fields": []}
                groups["default"]["fields"].append(f)

        shape_label = get_best_literal(g, node_shape, RDFS.label, lang) or \
                      get_best_literal(g, node_shape, SH.name, lang)
        shape_desc = get_best_literal(g, node_shape, RDFS.comment, lang) or \
                     get_best_literal(g, node_shape, SH.description, lang)
        
        target_class_desc = None
        target_class_docs = None
        if target_class:
            target_class_desc = get_best_literal(g, target_class, RDFS.comment, lang) or \
                                get_best_literal(g, target_class, SCHEMA.description, lang)
            target_class_docs = g.value(target_class, RDFS.isDefinedBy)

        shapes_data.append({
            "shapeUri": str(node_shape),
            "shapeLabel": str(shape_label) if shape_label else None,
            "shapeDescription": str(shape_desc) if shape_desc else None,
            "targetClass": str(target_class) if target_class else None,
            "targetClassDescription": str(target_class_desc) if target_class_desc else None,
            "targetClassDocs": str(target_class_docs) if target_class_docs else None,
            "structure": groups
        })
    return shapes_data

@app.post("/api/parse-shape")
async def parse_shape(
    ttl_body: str = Body(..., media_type="text/plain"),
    lang: str = "de",
    remote_resolve: bool = True
):
    try:
        g = Graph()
        g.parse(data=ttl_body, format="turtle")
        
        # --- Semantic Hub Logic: Auto-Resolve local namespaces ---
        INGE = Namespace("https://bamf.bund.de/inge/ns#")
        # Check if any subject or object uses the INGE namespace
        has_inge = any(str(s).startswith(str(INGE)) or str(o).startswith(str(INGE)) for s, p, o in g)
        
        if has_inge:
            ont_path = os.path.join(static_dir, "bamf_ont.ttl")
            if os.path.exists(ont_path):
                # Merge the local ontology graph for label resolution
                g.parse(ont_path, format="turtle")

        # --- Smart Resolve: Externe Begriffe nachladen (z.B. Schema.org Email) ---
        resolve_external_terms(g, remote_resolve=remote_resolve)

        data = parse_graph_to_ui(g, lang)
        data.sort(key=lambda x: sum(len(group["fields"]) for group in x["structure"].values()), reverse=True)
        return {"shapes": data}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/serialize")
async def serialize(
    data: dict = Body(...), 
    format: str = Body(...),
    target_class: str = Body(...),
    datatypes: dict = Body(default={})
):
    g = Graph()
    subject = URIRef(f"http://example.org/salvador/gui/resource/{abs(hash(str(data)))}")
    g.add((subject, RDF.type, URIRef(target_class)))
    
    for flat_key, value in data.items():
        if value is None or (isinstance(value, str) and value.strip() == ""):
            continue
        
        path = flat_key.split(">>>")
        current_subject = subject
        
        for i, part_uri in enumerate(path):
            uri = URIRef(part_uri)
            if i == len(path) - 1:
                # Get datatype for this URI if available (normalized match)
                norm_uri = str(uri).strip().rstrip('/')
                dt = datatypes.get(norm_uri)
                
                if isinstance(value, bool):
                    g.add((current_subject, uri, Literal(value)))
                elif dt and "boolean" in dt:
                    g.add((current_subject, uri, Literal(str(value).lower() == "true", datatype=XSD.boolean)))
                elif dt:
                    # Apply specific datatype from SHACL
                    g.add((current_subject, uri, Literal(value, datatype=URIRef(dt))))
                elif str(value).isdigit():
                    g.add((current_subject, uri, Literal(int(value))))
                else:
                    g.add((current_subject, uri, Literal(value)))
            else:
                # Navigate or create intermediate BNodes for substructures
                existing_bnode = g.value(current_subject, uri)
                if existing_bnode and isinstance(existing_bnode, (BNode, URIRef)):
                    current_subject = existing_bnode
                else:
                    new_bnode = BNode()
                    g.add((current_subject, uri, new_bnode))
                    current_subject = new_bnode

    if format == "nquads": return g.serialize(format="nquads")
    if format == "nt": return g.serialize(format="nt")
    
    if format == "simple":
        # Erstelle eine einfache, geschachtelte JSON-Struktur ohne LD-Info
        simple_res = {}
        for flat_key, value in data.items():
            if value is None or (isinstance(value, str) and value.strip() == ""):
                continue
            
            # Schlüssel bereinigen (nur lokaler Name der URI)
            path_parts = [p.split("/")[-1].split("#")[-1] for p in flat_key.split(">>>")]
            
            curr = simple_res
            for i, part in enumerate(path_parts):
                if i == len(path_parts) - 1:
                    curr[part] = value
                else:
                    if part not in curr:
                        curr[part] = {}
                    curr = curr[part]
        
        return json.dumps(simple_res, indent=2, ensure_ascii=False)

    jsonld_raw = g.serialize(format="json-ld")
    doc = json.loads(jsonld_raw)

    try:
        from pyld import jsonld
        if format == "expanded": return json.dumps(jsonld.expand(doc), indent=2, ensure_ascii=False)
        if format == "flattened": return json.dumps(jsonld.flatten(doc), indent=2, ensure_ascii=False)
        if format == "compacted":
            context = {"@vocab": "http://schema.org/"}
            return json.dumps(jsonld.compact(doc, context), indent=2, ensure_ascii=False)
        return json.dumps(doc, indent=2, ensure_ascii=False)
    except Exception:
        return json.dumps(doc, indent=2, ensure_ascii=False)

@app.post("/api/validate")
async def validate_data(
    data_json: Any = Body(...),
    shacl_ttl: str = Body(...)
):
    from pyshacl import validate
    try:
        # 1. Parse Data (JSON-LD)
        data_graph = Graph()
        data_graph.parse(data=json.dumps(data_json), format="json-ld")
        
        # 2. Parse SHACL
        shacl_graph = Graph()
        shacl_graph.parse(data=shacl_ttl, format="turtle")
        
        # 3. Validate
        conforms, results_graph, results_text = validate(
            data_graph,
            shacl_graph=shacl_graph,
            inference='rdfs',
            serialize_report_graph=False # We need the Graph object, not serialized bytes
        )
        
        errors = []
        if not conforms:
            # Better extraction of errors
            for result in results_graph.objects(None, SH.result):
                path = results_graph.value(result, SH.resultPath)
                msg = results_graph.value(result, SH.resultMessage)
                focus = results_graph.value(result, SH.focusNode)
                comp = results_graph.value(result, SH.sourceConstraintComponent)
                
                # Fallback message
                final_msg = str(msg) if msg else f"Invalider Wert für {str(path).split('/')[-1] if path else 'Feld'} (Constraint: {str(comp).split('#')[-1] if comp else 'Unbekannt'})"
                
                errors.append({
                    "path": str(path) if path else None,
                    "message": final_msg,
                    "focusNode": str(focus) if focus else None
                })
            
            # Debugging print to see what's happening in the background
            print(f"SHACL Validation: {len(errors)} errors found.")
        
        return {
            "conforms": bool(conforms),
            "report": results_text,
            "errors": errors
        }
    except Exception as e:
        return {"conforms": False, "report": f"Validation Error: {str(e)}", "errors": []}

@app.get("/api/list-examples")
async def list_examples():
    import os
    try:
        examples_dir = "backend/examples" if os.path.exists("backend/examples") else "examples"
        if not os.path.exists(examples_dir): return {"examples": []}
        files = sorted([f for f in os.listdir(examples_dir) if f.endswith(".ttl")])
        return {"examples": files}
    except Exception: return {"examples": []}

@app.get("/api/get-example/{filename}")
async def get_example(filename: str):
    import os
    try:
        examples_dir = "backend/examples" if os.path.exists("backend/examples") else "examples"
        filepath = os.path.join(examples_dir, filename)
        with open(filepath, "r") as f: return {"ttl": f.read()}
    except Exception: raise HTTPException(status_code=404, detail="File not found")

@app.get("/api/initial-shape")
async def get_initial_shape():
    import os
    try:
        examples_dir = "backend/examples" if os.path.exists("backend/examples") else "examples"
        target = os.path.join(examples_dir, "Employee.ttl")
        if not os.path.exists(target):
            files = [f for f in os.listdir(examples_dir) if f.endswith(".ttl")]
            if files: target = os.path.join(examples_dir, files[0])
        with open(target, "r") as f: return {"ttl": f.read()}
    except Exception:
        return {"ttl": "@prefix sh: <http://www.w3.org/ns/shacl#> .\n@prefix ex: <http://example.org/salvador/gui/> .\nex:EmptyShape a sh:NodeShape ."}