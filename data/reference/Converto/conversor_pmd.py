import sqlite3
import json
import os

# Nome do arquivo da sua ROM (pode mudar o nome se o seu for diferente)
nome_banco = "pokedex.9.sqlite"
pasta_destino = "banco_convertido_json"

if not os.path.exists(nome_banco):
    print(f"❌ Erro: Coloque o arquivo '{nome_banco}' na mesma pasta que este script!")
else:
    # Conecta no SQLite local
    conn = sqlite3.connect(nome_banco)
    cursor = conn.cursor()

    # Puxa a lista de todas as tabelas existentes no arquivo
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tabelas = [row[0] for row in cursor.fetchall()]

    os.makedirs(pasta_destino, exist_ok=True)
    print(f"📦 Convertendo {len(tabelas)} tabelas... Aguarde um instante!")

    # Varre e converte tabela por tabela
    for tabela in tabelas:
        cursor.execute(f"SELECT * FROM {tabela}")
        
        # Captura os nomes das colunas de forma dinâmica
        colunas = [description[0] for description in cursor.description]
        
        dados_tabela = []
        for row in cursor.fetchall():
            dados_tabela.append(dict(zip(colunas, row)))

        # Salva o arquivo JSON limpo na pasta de destino
        caminho_json = os.path.join(pasta_destino, f"{tabela}.json")
        with open(caminho_json, "w", encoding="utf-8") as f:
            json.dump(dados_tabela, f, ensure_ascii=False, indent=4)
        
        print(f"✅ Tabela '{tabela}' salva com sucesso!")

    conn.close()
    print(f"\n🎉 PRONTO! Todos os arquivos JSON estão salvos na pasta '{pasta_destino}'!")
