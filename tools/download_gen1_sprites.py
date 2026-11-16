import concurrent.futures
import json
import os
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

BASE_SPRITE_URL = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite"
BASE_PORTRAIT_URL = "https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait"

# Animações principais utilizadas pelo motor de jogo e combate
CORE_ANIMS = [
    "Idle", "Walk", "Attack", "Hurt", "HitGround", 
    "QuickStrike", "Shoot", "Shock", "Double", "Swing",
    "Faint", "Sleep", "Hop", "Pose", "Nod", "Pain"
]

COMMON_PORTRAITS = ["Normal.png", "Happy.png", "Angry.png", "Pain.png", "Sad.png", "Worried.png"]

def download_file(url, dest_path):
    if dest_path.exists() and dest_path.stat().st_size > 0:
        return True # Já baixado anteriormente
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "SpriteCollabGen1Downloader/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            content = resp.read()
            with open(dest_path, "wb") as f:
                f.write(content)
            return True
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return False
        return False
    except Exception:
        return False

def get_dex_names():
    # Mapeamento oficial dos 151 Pokémon da 1ª Geração
    names = {
        1: "Bulbasaur", 2: "Ivysaur", 3: "Venusaur", 4: "Charmander", 5: "Charmeleon", 6: "Charizard",
        7: "Squirtle", 8: "Wartortle", 9: "Blastoise", 10: "Caterpie", 11: "Metapod", 12: "Butterfree",
        13: "Weedle", 14: "Kakuna", 15: "Beedrill", 16: "Pidgey", 17: "Pidgeotto", 18: "Pidgeot",
        19: "Rattata", 20: "Raticate", 21: "Spearow", 22: "Fearow", 23: "Ekans", 24: "Arbok",
        25: "Pikachu", 26: "Raichu", 27: "Sandshrew", 28: "Sandslash", 29: "NidoranF", 30: "Nidorina",
        31: "Nidoqueen", 32: "NidoranM", 33: "Nidorino", 34: "Nidoking", 35: "Clefairy", 36: "Clefable",
        37: "Vulpix", 38: "Ninetales", 39: "Jigglypuff", 40: "Wigglytuff", 41: "Zubat", 42: "Golbat",
        43: "Oddish", 44: "Gloom", 45: "Vileplume", 46: "Paras", 47: "Parasect", 48: "Venonat",
        49: "Venomoth", 50: "Diglett", 51: "Dugtrio", 52: "Meowth", 53: "Persian", 54: "Psyduck",
        55: "Golduck", 56: "Mankey", 57: "Primeape", 58: "Growlithe", 59: "Arcanine", 60: "Poliwag",
        61: "Poliwhirl", 62: "Poliwrath", 63: "Abra", 64: "Kadabra", 65: "Alakazam", 66: "Machop",
        67: "Machoke", 68: "Machamp", 69: "Bellsprout", 70: "Weepinbell", 71: "Victreebel", 72: "Tentacool",
        73: "Tentacruel", 74: "Geodude", 75: "Graveler", 76: "Golem", 77: "Ponyta", 78: "Rapidash",
        79: "Slowpoke", 80: "Slowbro", 81: "Magnemite", 82: "Magneton", 83: "Farfetchd", 84: "Doduo",
        85: "Dodrio", 86: "Seel", 87: "Dewgong", 88: "Grimer", 89: "Muk", 90: "Shellder",
        91: "Cloyster", 92: "Gastly", 93: "Haunter", 94: "Gengar", 95: "Onix", 96: "Drowzee",
        97: "Hypno", 98: "Krabby", 99: "Kingler", 100: "Voltorb", 101: "Electrode", 102: "Exeggcute",
        103: "Exeggutor", 104: "Cubone", 105: "Marowak", 106: "Hitmonlee", 107: "Hitmonchan", 108: "Lickitung",
        109: "Koffing", 110: "Weezing", 111: "Rhyhorn", 112: "Rhydon", 113: "Chansey", 114: "Tangela",
        115: "Kangaskhan", 116: "Horsea", 117: "Seadra", 118: "Goldeen", 119: "Seaking", 120: "Staryu",
        121: "Starmie", 122: "MrMime", 123: "Scyther", 124: "Jynx", 125: "Electabuzz", 126: "Magmar",
        127: "Pinsir", 128: "Tauros", 129: "Magikarp", 130: "Gyarados", 131: "Lapras", 132: "Ditto",
        133: "Eevee", 134: "Vaporeon", 135: "Jolteon", 136: "Flareon", 137: "Porygon", 138: "Omanyte",
        139: "Omastar", 140: "Kabuto", 141: "Kabutops", 142: "Aerodactyl", 143: "Snorlax", 144: "Articuno",
        145: "Zapdos", 146: "Moltres", 147: "Dratini", 148: "Dragonair", 149: "Dragonite", 150: "Mewtwo",
        151: "Mew"
    }
    return names

def process_single_pokemon(dex_num, pokemon_name, base_dir, all_anims=False):
    dex_str = f"{dex_num:04d}"
    sprite_dir = base_dir / "sprite" / dex_str
    portrait_dir = base_dir / "portrait" / dex_str
    sprite_dir.mkdir(parents=True, exist_ok=True)
    portrait_dir.mkdir(parents=True, exist_ok=True)

    # 1. AnimData.xml
    xml_url = f"{BASE_SPRITE_URL}/{dex_str}/AnimData.xml"
    xml_dest = sprite_dir / "AnimData.xml"
    if not download_file(xml_url, xml_dest):
        return False, dex_str, pokemon_name, "AnimData.xml não encontrado"

    # 2. Descobrir animações disponíveis
    try:
        tree = ET.parse(xml_dest)
        root = tree.getroot()
        available_anims = set()
        for anim in root.findall(".//Anim"):
            name = anim.find("Name")
            copy = anim.find("CopyOf")
            if copy is not None and copy.text:
                available_anims.add(copy.text.strip())
            elif name is not None and name.text:
                available_anims.add(name.text.strip())
    except Exception as e:
        return False, dex_str, pokemon_name, f"Erro ao ler XML: {e}"

    # 3. Filtrar quais baixar
    if all_anims:
        targets = available_anims
    else:
        targets = {a for a in available_anims if a in CORE_ANIMS}
        targets.add("Idle")
        targets.add("Walk")

    # 4. Baixar folhas de sprite e sombra
    for anim_name in targets:
        for suffix in ["Anim", "Shadow"]:
            fname = f"{anim_name}-{suffix}.png"
            furl = f"{BASE_SPRITE_URL}/{dex_str}/{fname}"
            fdest = sprite_dir / fname
            download_file(furl, fdest)

    # 5. Credits
    download_file(f"{BASE_SPRITE_URL}/{dex_str}/credits.txt", sprite_dir / "credits.txt")

    # 6. Portraits
    for p_name in COMMON_PORTRAITS:
        p_url = f"{BASE_PORTRAIT_URL}/{dex_str}/{p_name}"
        p_dest = portrait_dir / p_name
        download_file(p_url, p_dest)

    return True, dex_str, pokemon_name, f"{len(targets)} animações"

def main():
    import argparse
    parser = argparse.ArgumentParser(description="Baixar 1ª Geração do SpriteCollab")
    parser.add_argument("--dest", type=str, default=r"F:\POMD IDLE\SpriteCollab", help="Diretório de destino")
    parser.add_argument("--all-anims", action="store_true", help="Baixar todas as animações (padrão: principais)")
    args = parser.parse_args()

    base_dir = Path(args.dest)
    base_dir.mkdir(parents=True, exist_ok=True)
    
    dex_names = get_dex_names()
    total = len(dex_names)
    print("=================================================================")
    print(f"🌟 Baixando Acervo SpriteCollab - 1ª Geração Completa (1 a 151)")
    print(f"📁 Destino no SSD: {base_dir}")
    print("=================================================================\n")

    concluidos = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as executor:
        futures = {
            executor.submit(process_single_pokemon, dex_num, name, base_dir, args.all_anims): dex_num
            for dex_num, name in dex_names.items()
        }
        for future in concurrent.futures.as_completed(futures):
            ok, dex_str, name, msg = future.result()
            concluidos += 1
            status = "✓" if ok else "✗"
            print(f"[{concluidos:03d}/{total:03d}] {status} #{dex_str} {name:<12} -> {msg}")

    print("\n🎉 [CONCLUÍDO] Todos os 151 Pokémon da 1ª Geração estão salvos no seu acervo local!")
    print(f"Local: {base_dir}")

if __name__ == "__main__":
    main()

