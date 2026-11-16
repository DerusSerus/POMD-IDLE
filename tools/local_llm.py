import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_PORT = 11434
DEFAULT_MODEL = "qwen2.5-coder:1.5b"

def get_base_url(port=DEFAULT_PORT):
    return f"http://127.0.0.1:{port}"

def check_server(port=DEFAULT_PORT):
    url = f"{get_base_url(port)}/api/tags"
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            models = [m.get("name") for m in data.get("models", [])]
            return True, models
    except Exception as e:
        return False, str(e)

def resolve_model(preferred_model=None, port=DEFAULT_PORT):
    ok, models = check_server(port)
    if not ok or not models:
        return preferred_model or DEFAULT_MODEL
    if preferred_model and any(preferred_model in m for m in models):
        for m in models:
            if preferred_model == m or m.startswith(preferred_model):
                return m
        return preferred_model
    for m in models:
        if "coder" in m:
            return m
    return models[0] if models else DEFAULT_MODEL

def generate(prompt, system=None, model=DEFAULT_MODEL, port=DEFAULT_PORT, temperature=0.2):
    url = f"{get_base_url(port)}/api/generate"
    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {
            "temperature": temperature
        }
    }
    if system:
        payload["system"] = system

    req_data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=req_data,
        headers={"Content-Type": "application/json"}
    )

    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            result = json.loads(resp.read().decode("utf-8"))
            return result.get("response", "")
    except urllib.error.URLError as e:
        raise RuntimeError(f"Erro ao conectar com Ollama em {url}: {e}")

def main():
    parser = argparse.ArgumentParser(description="Ponte AntiGravity -> LLM Local (Ollama)")
    parser.add_argument("--check", action="store_true", help="Verifica se o servidor Ollama está ativo e lista modelos")
    parser.add_argument("--prompt", type=str, help="Texto do prompt direto")
    parser.add_argument("--prompt-file", type=str, help="Caminho do arquivo contendo o prompt")
    parser.add_argument("--system", type=str, default="Você é um assistente sênior especialista em JavaScript e game design de Pokémon Mystery Dungeon. Retorne apenas o código solicitado, sem introduções ou explicações desnecessárias.", help="Instrução de sistema")
    parser.add_argument("--model", type=str, default=DEFAULT_MODEL, help=f"Modelo Ollama (padrão: {DEFAULT_MODEL})")
    parser.add_argument("--output", type=str, help="Arquivo de destino para salvar a resposta gerada")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="Porta do Ollama (padrão: 11434)")
    parser.add_argument("--temp", type=float, default=0.2, help="Temperatura (padrão: 0.2)")

    args = parser.parse_args()

    if args.check:
        ok, res = check_server(args.port)
        if ok:
            print(f"[OK] Servidor Ollama online na porta {args.port}!")
            print(f"Modelos instalados: {res}")
            sys.exit(0)
        else:
            print(f"[ERRO] Servidor Ollama não respondeu: {res}")
            sys.exit(1)

    prompt_content = ""
    if args.prompt_file:
        p = Path(args.prompt_file)
        if not p.exists():
            print(f"[ERRO] Arquivo de prompt não encontrado: {args.prompt_file}")
            sys.exit(1)
        prompt_content = p.read_text(encoding="utf-8")
    elif args.prompt:
        prompt_content = args.prompt
    else:
        print("[ERRO] Informe --prompt ou --prompt-file (ou use --check)")
        sys.exit(1)

    model_to_use = resolve_model(args.model, args.port)
    print(f"[*] Enviando requisição para IA Local ({model_to_use})...")
    resposta = generate(
        prompt=prompt_content,
        system=args.system,
        model=model_to_use,
        port=args.port,
        temperature=args.temp
    )

    if args.output:
        out_p = Path(args.output)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(resposta, encoding="utf-8")
        print(f"[OK] Resposta salva em: {args.output}")
    else:
        print("\n--- RESPOSTA DA IA LOCAL ---")
        print(resposta)

if __name__ == "__main__":
    main()

