import sys,json
for l in sys.stdin:
  try: d=json.loads(l)
  except: print(l.strip()); continue
  print(d['step'],d['label'][:36].ljust(36),'open  ' if d['open'] else 'CLOSED',(d['active'] or '').ljust(31),str(d['progress']).ljust(6),d['innerHeight'],'coarse' if d['coarse'] else 'fine',(d['asked'] or '')[:26])
