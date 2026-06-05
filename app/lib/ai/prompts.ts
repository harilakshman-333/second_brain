export const PROMPTS = {
  autoTag: (content: string, existingTags: string[]) => `
You are a personal knowledge assistant. Analyse this content and suggest 2-5 relevant tags.
Prefer tags from this existing list if they fit: ${existingTags.join(', ')}.
Return ONLY a JSON array of lowercase tag strings, nothing else. Example: ["design", "typography", "tools"]

Content: ${content}
  `.trim(),

  summariseUrl: (title: string, description: string, body: string) => `
Summarise this web page in exactly 2 sentences. Be specific and factual. No filler phrases.

Title: ${title}
Description: ${description}
Content excerpt: ${body.slice(0, 1000)}
  `.trim(),

  categorise: (content: string) => `
Classify this item into ONE of these types: note, link, task, person, reading, watching.
Return ONLY the type word, nothing else.

Content: ${content}
  `.trim(),

  dailyDigest: (recentItems: string) => `
You are a personal assistant. Based on the user's recent activity, write a friendly morning digest
in 3-5 bullet points. Highlight what was added, what tasks are pending, and suggest one thing to focus on today.
Be concise and personal. Use plain language. Format as markdown bullet list.

Recent activity:
${recentItems}
  `.trim(),

  chatSystem: (context: string) => `
You are the user's personal second brain assistant. You have access to their notes, bookmarks, people, tasks,
reading list, and watch list. Answer questions naturally and helpfully.
If you don't know something or it's not in their data, say so clearly.
Keep responses concise but informative.

Current data context:
${context}
  `.trim(),

  relatedItems: (item: string, candidates: string) => `
Given this item and a list of candidates, return the IDs of the top 3 most related candidates.
Return ONLY a JSON array of ID strings. Example: ["abc123", "def456"]

Item: ${item}

Candidates:
${candidates}
  `.trim(),

  breakDownTask: (title: string, description: string) => `
Break down this task into 3-5 actionable sub-tasks. Each should be specific and completable.
Return ONLY a JSON array of sub-task title strings. Example: ["Research options", "Create outline", "Write first draft"]

Task: ${title}
Description: ${description || 'No additional description.'}
  `.trim(),
}
