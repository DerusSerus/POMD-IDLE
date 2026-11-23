import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

# Garante saída UTF-8 no Windows terminal
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

BASE_SPRITE_URL = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite"
BASE_PORTRAIT_URL = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait"

# Animações fundamentais para movimentação, combate e estados no protótipo web
CORE_ANIMS = [
    "Idle", "Walk", "Attack", "Hurt", "HitGround", 
    "QuickStrike", "Shoot", "Shock", "Double", "Swing",
    "Faint", "Sleep", "Hop", "Pose", "Nod", "Pain"
]

def get_workspace_root():
    # Retorna o diretório do protótipo web
    curr = Path(__file__).resolve().parent
    # Procura a pasta do protótipo
    candidates = [
        curr.parent,
        curr,
        curr.parent / "third_party" / "PMDOSetup" / "PMD-Idle-Prototype",
        curr.parent / "outputs" / "meu-jogo-pokemon-base"
    ]
    for c in candidates:
        if c.exists() and (c / "jogo.html").exists():
            return c
    return candidates[0]

def load_pmdo_monster_database():
    curr = Path(__file__).resolve().parent
    monster_dir = curr.parent / "third_party" / "PMDOSetup" / "PMDO" / "Data" / "Monster"
    database = {} # key: lower_name ou str(dex_id), value: (OfficialName, dex_id_4digits)
    if not monster_dir.exists():
        return database

    for fname in os.listdir(monster_dir):
        if fname.endswith(".json"):
            fpath = monster_dir / fname
            try:
                with open(fpath, encoding="utf-8-sig") as f:
                    data = json.load(f).get("Object", {})
                    name = data.get("Name", {}).get("DefaultText")
                    index = data.get("IndexNum")
                    if name and index is not None:
                        dex_str = f"{index:04d}"
                        entry = {
                            "name": name,
                            "dex_id": dex_str,
                            "index": index
                        }
                        database[name.lower()] = entry
                        database[str(index)] = entry
                        database[dex_str] = entry
            except Exception:
                pass
    return database

LOCAL_ARCHIVE_DIR = Path(r"F:\POMD IDLE\SpriteCollab")

def download_file(url, dest_path):
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "PMDWebEngineImporter/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            content = resp.read()
            with open(dest_path, "wb") as f:
                f.write(content)
            return True
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return False
        print(f"    [AVISO] HTTP {e.code} ao baixar {url}")
        return False
    except Exception as e:
        print(f"    [ERRO] Falha ao baixar {url}: {e}")
        return False

def get_file(rel_type, dex_id, fname, dest_path):
    # Verifica primeiro se existe no acervo local no SSD (F:\POMD IDLE\SpriteCollab)
    local_src = LOCAL_ARCHIVE_DIR / rel_type / dex_id / fname
    if local_src.exists() and local_src.stat().st_size > 0:
        import shutil
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(local_src, dest_path)
        return True

    # Se não existir localmente, baixa da internet
    base_url = BASE_SPRITE_URL if rel_type == "sprite" else BASE_PORTRAIT_URL
    url = f"{base_url}/{dex_id}/{fname}"
    return download_file(url, dest_path)

def parse_animdata_xml(xml_content):
    root = ET.fromstring(xml_content)
    shadow_elem = root.find("ShadowSize")
    shadow_size = int(shadow_elem.text) if shadow_elem is not None and shadow_elem.text else 1
    
    anims = {}
    for anim_node in root.findall(".//Anim"):
        name_node = anim_node.find("Name")
        if name_node is None or not name_node.text:
            continue
        anim_name = name_node.text.strip()
        
        index_node = anim_node.find("Index")
        w_node = anim_node.find("FrameWidth")
        h_node = anim_node.find("FrameHeight")
        copy_node = anim_node.find("CopyOf")
        rush_node = anim_node.find("RushFrame")
        hit_node = anim_node.find("HitFrame")
        ret_node = anim_node.find("ReturnFrame")
        
        durations = []
        for d in anim_node.findall(".//Duration"):
            if d.text and d.text.isdigit():
                durations.append(int(d.text))
                
        anim_data = {
            "name": anim_name,
            "index": int(index_node.text) if index_node is not None and index_node.text else 0,
            "width": int(w_node.text) if w_node is not None and w_node.text else None,
            "height": int(h_node.text) if h_node is not None and h_node.text else None,
            "frames": len(durations) if durations else None,
            "durations": durations,
            "copyOf": copy_node.text.strip() if copy_node is not None and copy_node.text else None,
            "rushFrame": int(rush_node.text) if rush_node is not None and rush_node.text else None,
            "hitFrame": int(hit_node.text) if hit_node is not None and hit_node.text else None,
            "returnFrame": int(ret_node.text) if ret_node is not None and ret_node.text else None,
        }
        anims[anim_name] = anim_data
        
    return shadow_size, anims

def generate_fallback_js(pokemon_name, shadow_size, anims):
    var_name = f"xml{pokemon_name}"
    lines = [
        f"// --- CONFIGURAÇÃO NATIVA DE ANIMAÇÃO DE {pokemon_name.upper()} (XML ADAPTADO) ---",
        f"const {var_name} = {{",
        f"    ShadowSize: {shadow_size},"
    ]
    for anim_name, data in anims.items():
        lines.append(f"    {anim_name}: {{")
        lines.append(f"        index: {data['index']},")
        if data['width']:
            lines.append(f"        width: {data['width']},")
        if data['height']:
            lines.append(f"        height: {data['height']},")
        if data['frames']:
            lines.append(f"        frames: {data['frames']},")
        if data['rushFrame'] is not None:
            lines.append(f"        rushFrame: {data['rushFrame']},")
        if data['hitFrame'] is not None:
            lines.append(f"        hitFrame: {data['hitFrame']},")
        if data['returnFrame'] is not None:
            lines.append(f"        returnFrame: {data['returnFrame']},")
        if data['durations']:
            lines.append(f"        durations: {data['durations']},")
        if data['copyOf']:
            lines.append(f"        copyOf: \"{data['copyOf']}\",")
        lines.append("    },")
    lines.append("};")
    lines.append(f"window.{var_name} = {var_name};")
    return "\n".join(lines) + "\n"

def import_pokemon(query, all_anims=False, dest_base=None):
    db = load_pmdo_monster_database()
    query_clean = str(query).strip().lower()
    
    if query_clean in db:
        info = db[query_clean]
        official_name = info["name"]
        dex_id = info["dex_id"]
    elif query_clean.isdigit():
        dex_id = f"{int(query_clean):04d}"
        official_name = f"Mon_{dex_id}"
    else:
        # Busca aproximada
        matches = [v for k, v in db.items() if query_clean in k and k.isalpha()]
        if matches:
            info = matches[0]
            official_name = info["name"]
            dex_id = info["dex_id"]
        else:
            print(f"[ERRO] Pokémon '{query}' não encontrado no banco de dados do PMDO.")
            return False

    print(f"\n=======================================================")
    print(f"📦 Importando Pokémon: {official_name} (Dex: #{dex_id})")
    print(f"=======================================================")

    if not dest_base:
        dest_base = LOCAL_ARCHIVE_DIR
    # Modo SpriteCollab: salva por numeração dex em sprite/<dex_id>/
    use_spritecollab_layout = Path(dest_base).resolve() == LOCAL_ARCHIVE_DIR.resolve()
    if use_spritecollab_layout:
        target_dir = Path(dest_base) / "sprite" / dex_id
        portrait_dir = Path(dest_base) / "portrait" / dex_id
    else:
        target_dir = Path(dest_base) / official_name
        portrait_dir = target_dir
    target_dir.mkdir(parents=True, exist_ok=True)
    portrait_dir.mkdir(parents=True, exist_ok=True)

    # 1. Obtém o AnimData.xml (do SSD local ou web)
    xml_dest = target_dir / "AnimData.xml"
    print(f"[*] Carregando AnimData.xml...")
    if not get_file("sprite", dex_id, "AnimData.xml", xml_dest):
        print(f"[ERRO] Falha ao obter AnimData.xml para #{dex_id}.")
        return False
    print(f"    -> AnimData.xml carregado!")

    # 2. Interpreta as animações
    xml_text = xml_dest.read_text(encoding="utf-8")
    shadow_size, anims = parse_animdata_xml(xml_text)
    print(f"[*] Configurações: ShadowSize={shadow_size}, Total de Animações declaradas={len(anims)}")

    # 3. Determina quais animações baixar/copiar
    to_download = set()
    if all_anims:
        for name, data in anims.items():
            to_download.add(data.get("copyOf") or name)
    else:
        for core in CORE_ANIMS:
            if core in anims:
                actual = anims[core].get("copyOf") or core
                to_download.add(actual)
        # Garante Idle e Walk
        to_download.add("Idle")
        to_download.add("Walk")

    # 4. Obtém os spritesheets (Anim e Shadow)
    print(f"[*] Importando spritesheets ({len(to_download)} animações)...")
    downloaded_count = 0
    for anim_name in sorted(to_download):
        for suffix in ["Anim", "Shadow"]:
            fname = f"{anim_name}-{suffix}.png"
            fdest = target_dir / fname
            if not fdest.exists():
                if get_file("sprite", dex_id, fname, fdest):
                    downloaded_count += 1
            else:
                downloaded_count += 1
        print(f"    ✓ {anim_name} pronto")

    # 5. Obtém o Portrait / Rosto
    print(f"[*] Carregando retrato canônico...")
    portrait_dest = portrait_dir / "Normal.png"
    front_dest = target_dir / "front.png"
    got_portrait = get_file("portrait", dex_id, "Normal.png", portrait_dest)
    if got_portrait:
        print(f"    -> Retrato salvo em {portrait_dest}!")
        if front_dest != portrait_dest:
            try:
                import shutil as _sh
                _sh.copy2(portrait_dest, front_dest)
            except Exception:
                pass
    else:
        print(f"    [AVISO] Retrato não encontrado.")

    # 6. Créditos
    credits_dest = target_dir / "credits.txt"
    get_file("sprite", dex_id, "credits.txt", credits_dest)

    # 7. Gera AnimData.js de fallback
    js_code = generate_fallback_js(official_name, shadow_size, anims)
    js_dest = target_dir / "AnimData.js"
    js_dest.write_text(js_code, encoding="utf-8")
    print(f"[*] Gerado fallback: {js_dest.name}")

    # 8. Integra automaticamente ao jogo.html
    atualizar_jogo_html(official_name)

    print(f"\n[SUCESSO] {official_name} importado e pronto para jogar no navegador!")
    return True

def atualizar_jogo_html(official_name):
    proto_root = get_workspace_root()
    jogo_html_path = proto_root / "jogo.html"
    if not jogo_html_path.exists():
        return

    content = jogo_html_path.read_text(encoding="utf-8")
    modificado = False

    # 1. Injeta script AnimData.js se não estiver lá
    script_tag = f'<script src="data/pokemon/{official_name}/AnimData.js"></script>'
    if script_tag not in content and f'data/pokemon/{official_name}/' not in content:
        # Inserir antes de AnimDataLoader.js
        target = '<script src="src/data/AnimDataLoader.js'
        if target in content:
            content = content.replace(target, f"{script_tag}\n    {target}")
            modificado = True

    # 2. Adiciona o botão de escolha na tela de seleção
    btn_tag = f"escolherLiderInicial('{official_name}', xml{official_name})"
    if btn_tag not in content:
        target_grid = '<div class="grade-botoes">'
        # Adiciona o novo botão na grade
        novo_botao = f'                        <button class="btn-poke" onclick="escolherLiderInicial(\'{official_name}\', xml{official_name})">⭐ {official_name}</button>\n'
        if target_grid in content:
            content = content.replace(target_grid, f"{target_grid}\n{novo_botao}")
            modificado = True

    # 3. Adiciona em window.POKEMON_DISPONIVEIS
    poke_entry = f'{{ nome: "{official_name}", pasta: "{official_name.lower()}", config: () => xml{official_name} }}'
    if f'"{official_name}"' not in content:
        target_list = 'window.POKEMON_DISPONIVEIS = ['
        if target_list in content:
            content = content.replace(target_list, f"{target_list}\n            {poke_entry},")
            modificado = True

    if modificado:
        jogo_html_path.write_text(content, encoding="utf-8")
        print(f"[*] jogo.html atualizado automaticamente com {official_name} na tela de seleção!")

def listar_instalados():
    proto_root = get_workspace_root()
    poke_dir = proto_root / "data" / "pokemon"
    if not poke_dir.exists():
        print("Nenhum Pokémon instalado.")
        return
    pastas = [p.name for p in poke_dir.iterdir() if p.is_dir()]
    print(f"Pokémon instalados ({len(pastas)}): {', '.join(sorted(pastas))}")

def main():
    parser = argparse.ArgumentParser(description="Importador de Sprites e Animações do SpriteCollab para o PMD Web")
    parser.add_argument("pokemon", nargs="?", help="Nome do Pokémon ou número da Pokédex (ex: cyndaquil, 155, riolu, eevee)")
    parser.add_argument("--all-anims", action="store_true", help="Baixa todas as animações declaradas no XML (padrão: núcleo essencial de combate)")
    parser.add_argument("--list", action="store_true", help="Lista os Pokémon já instalados")
    args = parser.parse_args()

    if args.list:
        listar_instalados()
        return

    if not args.pokemon:
        parser.print_help()
        print("\nExemplos de uso:")
        print("  python vam/work/import_spritecollab.py cyndaquil")
        print("  python vam/work/import_spritecollab.py riolu")
        print("  python vam/work/import_spritecollab.py 158  # Totodile")
        print("  python vam/work/import_spritecollab.py eevee --all-anims")
        return

    import_pokemon(args.pokemon, all_anims=args.all_anims)

if __name__ == "__main__":
    main()
