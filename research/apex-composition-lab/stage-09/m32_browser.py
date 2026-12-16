"""Visible M3.2 acceptance journey, with read-only Web Audio measurements."""
from pilot import *
import math

steps=[]
def shot(name, instruction):
    steps.append(dict(title=name,body=instruction))
    p.screenshot(path=str(proof/f'journey-{len(steps):02}.png'))

def rename(name):
    p.fill('#instanceName',name)
    p.press('#instanceName','Enter')

def inspect_wire():
    click('#inside [data-inspect-link]')
    until("wireSel?.i==='Level'")

try:
 open_road()
 with tempfile.TemporaryDirectory() as td:
    folder=library_fixture(Path(td)/'My samples')
    scan(folder/'Demo reeds','bankPick')
    shot('Load a bank before adding an instrument','Library → Add sample bank. Audition lets you check a sample. Create Bayan with this bank assigns it in one edit.')
    click('#createBankBayan')
    check('atomic creation',ev('history9.length===1&&isBank(first("voice"))&&g.groups.length===1&&keyable()'))
    click('#undo');check('one undo',ev('!first("voice")&&libraryBanks.size===1&&!preferredBank'))
    click('#redo');rename('Bass Bayan')
    click('#inside [data-pin$="-level"]')
    first_id=ev('g.groups[0].id')
    shot('Name the Bass Bayan','Select its card, edit Instance name and press Enter. Pin Level to keep the manual trim in the Cockpit.')
    start()
    add('bayan');rename('Right hand')
    select_node(first_id);click('#groupBank')
    assert 'Use in Bass Bayan' in p.locator('#applyLibraryBank').inner_text()
    p.select_option('#bankTarget',label='Right hand')
    assert 'Use in Right hand' in p.locator('#applyLibraryBank').inner_text()
    click('#applyLibraryBank')

    p.keyboard.press('c')
    ev("""()=>{window.capture32=()=>{
      const [a,b]=g.nodes.filter(n=>n.k==='voice'),r=rack.get(a.id),s=rack.get(b.id);
      return {a:r.input.gain.value,b:s.input.gain.value,pa:peak(r.meter),pb:peak(s.meter),
        ar:r.voice?.playbackRate.value,br:s.voice?.playbackRate.value};
    };
    const a=first('voice');
    window.keep32=[engineSession,rack.get(a.id).voice,rack.get(first('filter').id),a.p.bankRef.id];
    window.initial32=capture32();
    window.continuity32=()=>{const a=first('voice');return [engineSession,rack.get(a.id).voice,rack.get(first('filter').id),a.p.bankRef.id].every((x,i)=>x===keep32[i])};
    }""")
    click('#new');click('[data-choice="control"]')
    p.select_option('#controlTarget',label='Bass Bayan · Level')
    shot('Preview the new control','Build → Control existing → Bass Bayan · Level. The preview lists new nodes and shows the Level multiplier.')
    click('#applyControl')
    mapping=ev('selected'); pedal=ev("first('throttle').id")
    wait(400)
    check('existing voice retained',ev("continuity32()&&g.nodes.filter(n=>n.k==='voice').length===2&&vehicle.gear===2"))
    shot('Throttle now controls one voice','The Map Range feeds the existing sampler’s Level socket. The trim remains adjustable. The other sampler keeps its original route.')
    # Stop changing road inputs and inject exact, local test values with the Inspector.
    select_node(pedal);click('#testPedal')
    readings=[]
    for v in (0,.5,1):
        field('test',v);wait(320)
        readings.append(ev('capture32()'))
    print('measurements',readings,flush=True)
    assert all(abs(row['a']/.76-v)<.002 for row,v in zip(readings,[.25,.625,1]))
    assert all((abs(row['b']-.76)<.002 and row['ar']==readings[0]['ar'] and row['br']==readings[0]['br']) for row in readings)
    assert all(abs(row['pa']/readings[-1]['pa']-v)<.045 for row,v in zip(readings,[.25,.625,1]))
    assert all(abs(row['pb']/readings[-1]['pb']-1)<.06 for row in readings)
    click('#toLive')
    select_node(mapping)
    shot('Inspect the mapping','From and To describe the input interval. Low and High set the multiplier. The Inspector shows the live input, output and saturation.')
    field('hi',.92)
    inspect_wire()
    assert 'Level' in p.locator('#inside').inner_text()
    click('#del')
    check('disconnect keeps trim',ev("!srcOf(first('voice').id,'Level')&&first('voice').p.level===.76&&continuity32()"))
    click('#undo')
    check('undo restores cable',ev("srcOf(first('voice').id,'Level').p.hi===.92&&continuity32()"))
    shot('Disconnect and undo','Choose the named Level cable under Destinations and select Disconnect cable. Undo restores the exact map and cable. The engine and sampler continue.')
    if not p.is_visible('#pads'):click('#padToggle')
    select_node(first_id)
    inst=Path(td)/'instrument.json'
    download('saveInstrument',inst)
    doc=json.loads(inst.read_text())['graph']
    assert any(n['k']=='map' and n['p']['hi']==.92 for n in doc['nodes'])
    assert any(n['k']=='throttle' for n in doc['nodes'])
    click('#save');p.fill('#rename','Bass control')
    project=Path(td)/'project.json'
    download('download',project)
    assert ev('continuity32()&&vehicle.gear===2')
    expected=json.loads(project.read_text())['graph']
    p.reload();wait(450)
    choose_project(project)
    assert json.loads(ev('JSON.stringify(g)'))==expected
    click('#mixToggle')
    assert 'Missing bank' in p.locator('#channels [data-status]').nth(1).inner_text()
    shot('Identify the missing recording','A fresh session restores the file reference. Mix and Library explain which instrument needs its samples.')
    moved=Path(td)/'Moved folder';(folder/'Demo reeds').rename(moved)
    scan(moved,'bankPick');click('#close')
    click('#padToggle');p.select_option('#target',label='1 · Bass Bayan · Rast');p.keyboard.press('c')
    until("bankFor(first('voice'))&&peak(rack.get(first('voice').id).meter)>.001")
    check('relink same project',ev("first('voice').p.bankRef.id===bankFor(first('voice')).id&&srcOf(first('voice').id,'Level').p.hi===.92"))
    shot('Relink the moved folder','Library → Add sample bank. Select the moved folder. Press C to hear the restored instrument.')
    click('#presets')
    with p.expect_file_chooser() as chooser:click('#loadInstrument')
    chooser.value.set_files(inst)
    check('instrument export imports portable map',ev("""()=>{const a=assembly(selected);const v=a.members.map(by).find(isBank);
      return srcOf(v.id,'Level').p.hi===.92&&bankFor(v)&&g.nodes.filter(n=>n.k==='throttle').length===1;
    }"""))

    (proof/'journey.json').write_text(json.dumps(steps,indent=2))
    (proof/'control-audio.json').write_text(json.dumps(readings,indent=2))
finally:finish()
