# Ollama Setup Guide
## Linux · Local LLM for Second Brain

---

## 1. Check Your Setup

```bash
# Verify Ollama is installed
ollama --version

# Check if the Ollama service is running
systemctl status ollama
# or
ps aux | grep ollama

# Test the API directly
curl http://localhost:11434/api/tags
# Should return JSON with your installed models
```

If Ollama is not running:
```bash
# Start it manually
ollama serve

# Or enable as a system service (recommended)
systemctl enable --now ollama
```

---

## 2. Choose and Pull a Model

Run `ollama list` to see what you already have. If the list is empty, pull one:

### Recommended models (in order of preference)

```bash
# Option A: Best balance — fast + good quality (recommended default)
ollama pull llama3.2:3b
# Size: ~2 GB | RAM needed: ~4 GB

# Option B: Higher quality, slower
ollama pull llama3.1:8b
# Size: ~5 GB | RAM needed: ~8 GB

# Option C: Excellent alternative
ollama pull mistral:7b
# Size: ~4 GB | RAM needed: ~6 GB

# Option D: Smallest / fastest (low-end hardware)
ollama pull llama3.2:1b
# Size: ~1 GB | RAM needed: ~2 GB

# Option E: Google's model, good quality
ollama pull gemma3:4b
# Size: ~3 GB | RAM needed: ~5 GB
```

### How to pick:
```bash
# Check your available RAM
free -h

# Check your GPU (if you have one — Ollama uses it automatically)
nvidia-smi        # for NVIDIA
rocm-smi          # for AMD

# With a GPU: go for llama3.1:8b or mistral:7b
# Without GPU / low RAM: go for llama3.2:3b
```

---

## 3. Test the Model

```bash
# Interactive chat test
ollama run llama3.2:3b
# Type: "Suggest 3 tags for a note about JavaScript performance"
# Press Ctrl+D to exit

# API test (what the app uses)
curl http://localhost:11434/api/generate \
  -d '{"model":"llama3.2:3b","prompt":"Reply with only a JSON array of 3 tags for: JavaScript performance tips","stream":false}'
```

---

## 4. How the App Calls Ollama

The Second Brain app connects to Ollama at `http://localhost:11434`. No API key needed.

Two types of calls:

### Single-shot (tagging, summarising, categorising)
```bash
# POST /api/generate
curl http://localhost:11434/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama3.2:3b",
    "prompt": "Your prompt here",
    "stream": false
  }'
# Response: {"response": "...", "done": true, ...}
```

### Streaming chat (AI chat panel)
```bash
# POST /api/chat — returns newline-delimited JSON stream
curl http://localhost:11434/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama3.2:3b",
    "messages": [
      {"role": "system", "content": "You are a helpful assistant."},
      {"role": "user", "content": "Hello!"}
    ],
    "stream": true
  }'
# Each line: {"message":{"role":"assistant","content":"Hello"},"done":false}
# Final line: {"done":true}
```

---

## 5. Performance Tips

```bash
# Keep Ollama running as a service so there's no cold-start delay
sudo systemctl enable ollama
sudo systemctl start ollama

# If using NVIDIA GPU — check Ollama is using it
ollama run llama3.2:3b "hello"
# Should show GPU usage in nvidia-smi

# Set the number of GPU layers (if partial GPU offload needed)
OLLAMA_GPU_LAYERS=20 ollama serve

# Adjust context window (default is 2048 — fine for our use case)
# The app sends short prompts, so default is fine
```

---

## 6. Switching Models in the App

The Settings page in the app shows a dropdown of all your installed models (it calls `GET /api/ollama/models` which runs `ollama list` internally). You can switch models without restarting the app.

To add a new model:
```bash
ollama pull gemma3:4b   # pull while app is running — works fine
```
Then refresh the Settings page and select the new model.

---

## 7. Troubleshooting

### "Connection refused" error in app
```bash
# Check Ollama is running
curl http://localhost:11434/api/tags

# If not running:
ollama serve &
# or
systemctl start ollama
```

### Model generates garbage / wrong format
The app uses structured prompts asking for JSON. If a small model ignores the format:
- Switch to a larger model (`llama3.1:8b` or `mistral:7b`)
- Or use the Settings page to edit the prompt and add: "You MUST return only valid JSON, no explanation."

### AI responses are slow
- Use a smaller model: `llama3.2:1b` or `llama3.2:3b`
- Make sure Ollama is using your GPU if you have one (`nvidia-smi` during inference should show usage)
- The app fires AI tasks in the background — slow responses won't block the UI

### Out of memory errors
```bash
# Check which models are loaded
curl http://localhost:11434/api/ps

# Unload a model to free RAM
curl http://localhost:11434/api/generate \
  -d '{"model":"llama3.1:8b","keep_alive":0}'
  
# Then run a smaller model
```

---

## 8. Useful Ollama Commands

```bash
ollama list                    # list installed models
ollama pull modelname          # download a model
ollama rm modelname            # delete a model
ollama show modelname          # show model info
ollama ps                      # show running models
ollama run modelname           # interactive chat
curl localhost:11434/api/tags  # API: list models
curl localhost:11434/api/ps    # API: running models
```
