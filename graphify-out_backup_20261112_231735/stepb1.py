import json
from pathlib import Path
from graphify.cache import check_semantic_cache

# Load uncached files
uncached_files = []
with open('graphify-out/.graphify_uncached.txt', 'r', encoding='utf-8') as f:
    uncached_files = [line.strip() for line in f if line.strip()]

# Split into chunks (max 25 files and ~6000 lines)
chunked = []
current_chunk = []
current_lines = 0

def get_line_count(file_path):
    with open(file_path, 'r', encoding='utf-8', errors='replace') as f:
        return sum(1 for _ in f)

for file_path in uncached_files:
    if len(current_chunk) >= 25 or current_lines >= 6000:
        chunked.append(current_chunk)
        current_chunk = []
        current_lines = 0
    current_chunk.append(file_path)
    current_lines += get_line_count(file_path)

if current_chunk:
    chunked.append(current_chunk)

# Save chunked files
chunked_path = 'graphify-out/.graphify_chunk_01.json'
with open(chunked_path, 'w', encoding='utf-8') as f:
    json.dump(chunked, f, indent=2, ensure_ascii=False)