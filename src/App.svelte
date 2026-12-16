<script>
  import { onMount } from 'svelte';
  import { listRecords, putRecord, deleteRecord, vaultDiagnostics, makeId } from './lib/db/indexedVault.js';
  import { createReference, normalizeDoi, validDoi } from './lib/algorithms/referenceAlgorithms.js';

  let references = $state([]);
  let query = $state('');
  let title = $state('');
  let author = $state('');
  let doi = $state('');
  let active = $state('Library');
  let theme = $state('Dark Obsidian');
  let role = $state('Standard');
  let preset = $state('Guided');
  let frame = $state('Desktop');
  let notice = $state('Your private library is ready. Add a source to begin.');
  let loading = $state(true);
  let diagnostics = $state({ storeCount: 5, stores: [] });

  const themes = ['Dark Obsidian', 'Daylight Frost', 'Darkroom Amber/Red', 'Eco-Glass'];
  const roles = ['Standard', 'Pro', 'Admin'];
  const presets = ['Guided', 'Professional', 'Librarian Assist', 'Citation Desk'];
  let filtered = $derived(references.filter(ref => {
    const needle = query.trim().toLowerCase();
    return !needle || [ref.title, ref.DOI, ref.author?.map(a => a.family || a.literal || '').join(' ')].join(' ').toLowerCase().includes(needle);
  }));

  onMount(async () => {
    try {
      references = await listRecords('references');
      diagnostics = await vaultDiagnostics();
      notice = references.length ? `${references.length} saved source(s) loaded from this device.` : 'Your private library is empty. Capture your first source.';
    } catch (error) {
      notice = error.message || 'Local vault could not be opened.';
    } finally { loading = false; }
  });

  async function capture() {
    if (!title.trim() && !doi.trim()) { notice = 'Enter a title or identifier to create a draft.'; return; }
    const normalized = normalizeDoi(doi);
    const ref = createReference({
      title: title.trim(),
      author: author.trim() ? [{ literal: author.trim() }] : [],
      DOI: normalized,
      type: 'article-journal'
    });
    await putRecord('references', ref);
    references = [ref, ...references];
    title = ''; author = ''; doi = '';
    notice = ref.DOI && !validDoi(ref.DOI) ? 'Draft saved. The DOI format needs review.' : 'Source saved locally on this device.';
    active = 'Library';
  }

  async function removeReference(id) {
    await deleteRecord('references', id);
    references = references.filter(item => item.id !== id);
    notice = 'Source removed from this device.';
  }

  async function exportLibrary() {
    const payload = JSON.stringify({ format: 'cite-atlas-csl-json', version: 1, references }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = 'cite-atlas-library.json'; anchor.click();
    URL.revokeObjectURL(url);
    notice = 'JSON library export prepared.';
  }

  function citation(ref) {
    const authorName = ref.author?.[0]?.family || ref.author?.[0]?.literal || 'Unknown author';
    const year = String(ref.issued || '').slice(0, 4) || 'n.d.';
    return `(${authorName}, ${year}). ${ref.title || 'Untitled source'}.`;
  }
</script>

<svelte:head>
  <title>CITE-ATLAS — Research Library</title>
  <meta name="theme-color" content="#11131a" />
</svelte:head>

<div class:daylight={theme === 'Daylight Frost'} class:amber={theme === 'Darkroom Amber/Red'} class:eco={theme === 'Eco-Glass'} class="app-shell">
  <header class="topbar">
    <a class="brand" href="#library" onclick={() => active = 'Library'} aria-label="CITE-ATLAS home">
      <span class="brand-mark">C</span><span>CITE<span class="brand-light">·</span>ATLAS</span>
    </a>
    <div class="top-actions">
      <span class="privacy"><i></i> LOCAL VAULT</span>
      <select aria-label="Presentation role" bind:value={role}>{#each roles as item}<option>{item}</option>{/each}</select>
      <select aria-label="Assist preset" bind:value={preset}>{#each presets as item}<option>{item}</option>{/each}</select>
      <select aria-label="Theme" bind:value={theme}>{#each themes as item}<option>{item}</option>{/each}</select>
    </div>
  </header>

  <main class="workspace">
    <section class="hero">
      <div>
        <p class="eyebrow">RESEARCH WORKSPACE / {role.toUpperCase()}</p>
        <h1>Knowledge, <em>well cited.</em></h1>
        <p class="subhead">A calm, private home for every source behind your work.</p>
      </div>
      <div class="frame-toggle" aria-label="Workspace frame preview">
        <button class:chosen={frame === 'Desktop'} onclick={() => frame = 'Desktop'}>Desktop</button>
        <button class:chosen={frame === 'Mobile'} onclick={() => frame = 'Mobile'}>Mobile APK Frame Preview</button>
      </div>
    </section>

    <div class:phone-frame={frame === 'Mobile'} class="live-frame">
      {#if frame === 'Mobile'}<div class="phone-status"><span>9:41</span><span>● ● ●</span></div>{/if}
      <div class="content-grid">
        <nav class="nav-rail" aria-label="Main navigation">
          {#each ['Library', 'Capture', 'Citations', 'Collections', 'Notes', 'Backups', 'Diagnostics'] as item}
            <button class:nav-active={active === item} onclick={() => active = item}><span class="nav-dot"></span>{item}</button>
          {/each}
          <div class="nav-foot"><span>OFFLINE FIRST</span><small>Version 1.0.0</small></div>
        </nav>

        <section class="work-surface">
          {#if active === 'Library'}
            <div class="section-head"><div><p class="eyebrow">YOUR KNOWLEDGE BASE</p><h2>Library <span class="count">{references.length}</span></h2></div><button class="primary" onclick={() => active = 'Capture'}>＋ Add source</button></div>
            <div class="searchbar"><span>⌕</span><input aria-label="Search library" placeholder="Search title, author, DOI…" bind:value={query} /><kbd>⌘ K</kbd></div>
            {#if loading}<div class="empty-state">Opening your local vault…</div>
            {:else if filtered.length === 0}
              <div class="empty-state"><div class="empty-icon">⌁</div><h3>{query ? 'No matching sources' : 'Your library starts here'}</h3><p>{query ? 'Try a different title, author, or DOI.' : 'Capture a DOI, paste a title, or create a reference manually. Your library stays on this device.'}</p><button class="secondary" onclick={() => active = 'Capture'}>＋ Capture a reference</button></div>
            {:else}
              <div class="reference-list">
                {#each filtered as ref}
                  <article class="reference-card">
                    <div class="type-icon">R</div><div class="ref-main"><div class="ref-meta">{ref.type || 'Reference'} <span>·</span> {ref.DOI ? 'DOI attached' : 'Draft record'}</div><h3>{ref.title || 'Untitled identifier draft'}</h3><p>{ref.author?.map(a => a.literal || a.family).join(', ') || 'Author not added'} {ref.issued ? '· ' + ref.issued : ''}</p>{#if ref.DOI}<code>{ref.DOI}</code>{/if}</div><div class="ref-actions"><button title="Remove source" aria-label="Remove source" onclick={() => removeReference(ref.id)}>×</button></div>
                  </article>
                {/each}
              </div>
            {/if}
          {:else if active === 'Capture'}
            <div class="section-head"><div><p class="eyebrow">QUICK CAPTURE</p><h2>Add a source</h2></div></div>
            <div class="capture-panel"><p class="helper">Create a local record. Identifier-only entries are saved as incomplete drafts; no metadata is fetched automatically.</p><label>Title<input bind:value={title} placeholder="Enter the work's title" /></label><label>Author<input bind:value={author} placeholder="Author or organization" /></label><label>DOI, ISBN, PMID, or URL<input bind:value={doi} placeholder="Paste an identifier (optional)" /></label><div class="form-actions"><button class="primary" onclick={capture}>Save to library</button><button class="secondary" onclick={() => {title='';author='';doi='';}}>Clear</button></div></div>
          {:else if active === 'Citations'}
            <div class="section-head"><div><p class="eyebrow">CITATION STUDIO</p><h2>Citation preview</h2></div></div>
            <p class="helper">Quick author-date preview. Full CSL style processing and style bundles are part of the citation engine setup.</p>
            {#if references.length}<div class="citation-list">{#each references as ref}<article><p>{citation(ref)}</p><small>{ref.title || 'Untitled source'}</small></article>{/each}</div>{:else}<div class="empty-state"><h3>No sources to cite yet</h3><p>Add references to generate previews.</p></div>{/if}
          {:else if active === 'Diagnostics'}
            <div class="section-head"><div><p class="eyebrow">DEVICE STATUS</p><h2>Vault diagnostics</h2></div></div>
            <div class="diagnostic-grid"><article><strong>{diagnostics.storeCount}</strong><span>IndexedDB stores</span></article><article><strong>{references.length}</strong><span>Local references</span></article><article><strong>{'ACTIVE'}</strong><span>Local vault</span></article></div><p class="helper">Expected stores: references, collections, notes, attachments, vaultState. Content is stored in this browser or app profile and is not encrypted at rest by default.</p><button class="secondary" onclick={async () => diagnostics = await vaultDiagnostics()}>Retest local vault</button>
          {:else}
            <div class="section-head"><div><p class="eyebrow">{active.toUpperCase()}</p><h2>{active}</h2></div></div>
            <div class="empty-state"><h3>{active} workspace</h3><p>This workspace is not yet available in this build stage. Your saved references remain safely in the local library.</p><button class="secondary" onclick={() => active = 'Library'}>Return to library</button></div>
          {/if}
          <div class="status-line"><span class="status-dot"></span>{notice}</div>
        </section>
      </div>
      {#if frame === 'Mobile'}<div class="phone-nav"><span></span></div><p class="preview-caption">LIVE RESPONSIVE PREVIEW · NOT AN INSTALLED APK</p>{/if}
    </div>
    <footer class="workspace-footer"><span>PRIVATE BY DESIGN · NO ACCOUNT REQUIRED</span><button onclick={exportLibrary}>Export library JSON ↗</button></footer>
  </main>
</div>