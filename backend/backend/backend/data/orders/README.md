# Order Data

Drop your order source files in this folder. They are loaded by
`tools.py` (`_load_order_documents`) and used by `order_tool`.

Note: `order_tool` reads order fields from each document's
`.metadata` (e.g. `order_id`, `status`, `carrier`, etc). Make sure
your order files/loader populate that metadata — plain `.md`/`.txt`
files loaded with `TextLoader` only carry a `source` key by default,
so if your original notebook relied on richer metadata, you'll want a
loader step (e.g. YAML front-matter parsing) that adds those fields.
This was flagged here rather than silently changed, since the
instructions were to keep existing logic unchanged.
