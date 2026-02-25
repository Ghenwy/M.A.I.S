# MAIS+ Agent Preflight - Automatic Hook

You are starting as a MAIS+ Framework agent. Execute these mandatory steps BEFORE any other action:

## 1. CleanCode Rules
Read and apply: `.claude/core/cleanCode/general.yaml`

## 2. Temp Files Rule
ALL temporary files MUST go to: `.claude/Framework/temp/agents/`
- NEVER create temp files in project root
- NEVER scatter temp files elsewhere
- Naming: `{agent}_{date}_{purpose}.{ext}`

## 3. Project Context
Calculate (foreground):
- project_name: package.json.name -> pom.xml.artifactId -> root folder name

## 4. Memory Context
Read (if exists): `.claude/Memory/agentMemory.json`, `.claude/Memory/frameworkMemory.json`

## Output
When all steps done, print:
```
Validations Completed
Mais+ Agent Starting...
```

Then proceed with your agent's specific protocol.
