// Serve the read-only preview from exported public and synthetic fixtures.
const nativeFetch = window.fetch.bind(window);
const snapshots = new Map();
window.fetch = async (input, options) => {
  const url = new URL(input instanceof Request ? input.url : input, location.href);
  if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return nativeFetch(input, options);
  const key = url.searchParams.get('dataset') === 'ivanhoe' ? 'ivanhoe' : 'demo';
  if (!snapshots.has(key)) {
    snapshots.set(key, nativeFetch('/doma-world-staging/' + key + '.json').then(response => {
      if (!response.ok) throw new Error('Preview snapshot unavailable.');
      return response.json();
    }).catch(error => {
      snapshots.delete(key);
      throw error;
    }));
  }
  const {world, cards} = await snapshots.get(key);
  if (url.pathname === '/api/world') return Response.json(world);
  if (url.pathname === '/api/search') {
    const query = (url.searchParams.get('q') ?? '').replace(/[\s,]+/g,' ').trim().toLowerCase();
    if (!query || query.length > 100) return Response.json({error:'Enter a search of 1 to 100 characters.'},{status:400});
    const postcode = key === 'ivanhoe' ? ' 3079' : '';
    const results = world.properties
      .filter(p => (p.address + ' ' + p.suburb + postcode).toLowerCase().includes(query))
      .sort((a,b) => a.address.localeCompare(b.address)).slice(0,20);
    return Response.json({results});
  }
  const id = url.pathname.match(/^\/api\/properties\/([a-z0-9-]+)$/)?.[1];
  if (id && Object.hasOwn(cards,id)) return Response.json(cards[id]);
  return Response.json({error:'Resource not found.'},{status:404});
};

await import("/doma-world-staging/assets/index-CtIv1Tcl.js");
