"""Read only the public sports fields in AdminFut's official XLSX reports.
No registration documents, raw workbooks or personal identifiers are stored.
Stop on HTTP 429; never bypass the public service limit.
"""
import io,json,re,time,unicodedata,urllib.request,urllib.error,zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

SITE="https://www.juventinorosasliga.com"
CATS={"1":"2","2":"6","3":"3","4":"5","5":"4"}
NS={"m":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
def norm(v):
    return re.sub(r"[^A-Z0-9]","",unicodedata.normalize("NFD",str(v or "")).encode("ascii","ignore").decode().upper())
def clean(v):return " ".join(str(v or "").split())
def xlsx_rows(data):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        strings=[]
        if "xl/sharedStrings.xml" in z.namelist():
            strings=["".join(t.text or "" for t in s.findall(".//m:t",NS)) for s in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si",NS)]
        sheets=[]
        for name in sorted(z.namelist()):
            if not re.fullmatch(r"xl/worksheets/sheet\d+\.xml",name):continue
            rows=[]
            for row in ET.fromstring(z.read(name)).findall(".//m:row",NS):
                cells={}
                for c in row.findall("m:c",NS):
                    col=re.match(r"[A-Z]+",c.get("r",""))
                    if not col:continue
                    idx=0
                    for char in col.group():idx=idx*26+ord(char)-64
                    v=c.findtext("m:v",default="",namespaces=NS)
                    if c.get("t")=="s":v=strings[int(v)] if v.isdigit() and int(v)<len(strings) else ""
                    elif c.get("t")=="inlineStr":v="".join(t.text or "" for t in c.findall(".//m:t",NS))
                    cells[idx-1]=clean(v)
                if cells:rows.append([cells.get(i,"") for i in range(max(cells)+1)])
            sheets.append(rows)
        return sheets

ALIASES={
 "player":{"JUGADOR","NOMBRE","NOMBREJUGADOR","NOMBREDELJUGADOR"},
 "team":{"EQUIPO","CLUB"},
 "goals":{"GOLES","TOTALGOLES","GOLESANOTADOS"},
 "type":{"TIPO","TIPODETARJETA","TARJETA"},
 "total":{"TOTAL","CANTIDAD","TARJETAS"},
 "yellow":{"AMARILLAS","TARJETASAMARILLAS","TA"},
 "red":{"ROJAS","TARJETASROJAS","TR"},
 "penalty":{"CASTIGO","SANCION","JORNADASDECASTIGO"},
 "pending":{"PENDIENTES","JORNADASPENDIENTES","RESTANTES"},
}
def index(row,key):
    return next((i for i,v in enumerate(row) if norm(v) in ALIASES[key]),None)
def parse(sheets,kind,teams):
    sections=[]
    for sheet in sheets:
        for i,row in enumerate(sheet):
            player,team=index(row,"player"),index(row,"team")
            if player is None or team is None:continue
            goals,typ,total=index(row,"goals"),index(row,"type"),index(row,"total")
            y,r=index(row,"yellow"),index(row,"red")
            penalty,pending=index(row,"penalty"),index(row,"pending")
            if kind=="scorers" and goals is None:continue
            if kind=="cards" and not ((typ is not None and total is not None) or (y is not None and r is not None)):continue
            if kind=="suspensions" and penalty is None:continue
            out=[]; invalid=0
            for vals in sheet[i+1:]:
                get=lambda j:clean(vals[j]) if j is not None and j<len(vals) else ""
                name,club=get(player),get(team)
                if not name or not club or norm(name) in ALIASES["player"]:continue
                if norm(club) not in teams and not (kind=="suspensions" and norm(club)=="EXPULSADODELALIGA"):invalid+=1;continue
                if norm(name) in teams:continue
                if kind=="scorers" and get(goals).isdigit():out.append([name,club,get(goals)])
                elif kind=="cards":
                    if typ is not None and total is not None and get(total).isdigit() and norm(get(typ)) in {"AMARILLA","ROJA","AMARILLAS","ROJAS"}:out.append([get(typ),name,club,get(total)])
                    elif y is not None and r is not None:
                        for label,j in [("Amarilla",y),("Roja",r)]:
                            if get(j).isdigit() and int(get(j))>0:out.append([label,name,club,get(j)])
                elif kind=="suspensions" and get(penalty):out.append([name,club,get(penalty),get(pending)])
            if out and not invalid:sections.append(out)
            break
    if len(sections)!=1:return None
    rows=sections[0]
    if kind=="scorers":
        rows.sort(key=lambda r:-int(r[-1]))
        rows=[[str(i+1),*r] for i,r in enumerate(rows)]
    return rows

def main():
    d=json.loads(Path("data/official-live.json").read_text())
    result={}; stopped=False
    for cat,season in CATS.items():
        c=d["categories"][cat]
        teams={norm(r[1]) for b in c["standings"] for r in b["rows"]}
        teams.update(norm(t) for t in c.get("rosters",{}))
        out=result[cat]={}
        for key,path in [("scorers","goleo"),("cards","tarjetas"),("suspensions","castigados")]:
            if stopped:out[key]={"status":"not-requested-rate-limit"};continue
            url=f"{SITE}/reportes/{path}/xlsx/?categoria={cat}&temporada={season}"
            try:
                request=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0","Accept":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})
                with urllib.request.urlopen(request,timeout=25) as response:
                    data=response.read(8_000_001)
                if len(data)>8_000_000:raise ValueError("report exceeds limit")
                sheets=xlsx_rows(data); rows=parse(sheets,key,teams)
                out[key]={"source":url,"status":"candidate" if rows else "unverified-schema-or-empty","rows":rows or []}
            except urllib.error.HTTPError as e:
                out[key]={"source":url,"status":f"HTTP {e.code}"}
                if e.code==429:stopped=True
            except Exception as e:out[key]={"source":url,"status":"unavailable","error":type(e).__name__}
            print(cat,key,out[key]["status"],len(out[key].get("rows",[])),flush=True)
            if not stopped:time.sleep(3)
    Path("data/adminfut-public-report-candidates.json").write_text(json.dumps({"source":SITE,"reports":result},ensure_ascii=False,indent=2)+"\n")
if __name__=="__main__":main()
