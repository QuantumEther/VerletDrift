"""Open packaged examples without uploads and diagnose a missing voice in a live mix."""
from pilot import *
import hashlib
try:
    click('#open');click('[data-choice=examples]');click('[data-choice="file:Second-gear"]')
    text=p.locator('#dialogbody').inner_text()
    assert 'exact embedded' in text and 'intentionally muted' in text and 'Missing banks' in text
    click('#replace')
    check('same source reference',ev("choiceSource().kind==='file'&&embeddedEngine(choiceSource())&&!missing()&&first('motor').mute&&!libraryEngines.size"))
    check('digest',ev('assets.fixtureDigest')==hashlib.sha256((root.parent/'stage-01/fixture/base.wav').read_bytes()).hexdigest())
    click('#library')
    click('#demoPick');until('!libraryTask&&libraryBanks.size===1')
    click('#close')
    ignition()
    wait(250)
    assert ev("first('motor').mute&&peak(rack.get('car').meter)<1e-5&&g.nodes.filter(isBank).every(n=>bankFor(n))")
    click('#stop')
    click('#open');click('[data-choice=examples]');click('[data-choice="file:Two-manuals"]');click('#replace')
    p.keyboard.press('c')
    until("g.groups.length===3&&peak(finalMeter)>.001")
    click('#open');click('[data-choice=examples]');click('[data-choice="file:Bayan-Instrument"]');click('#addExample')
    until("g.groups.length===4&&bankFor(g.nodes.find(isBank))")
    # Missing dependent voice behind chained return mixers, with audible siblings.
    ev("""()=>{
      const n=g.nodes.find(isBank);window.missingVoice=n.id;window.saved32=n.p.bankRef.id;
      change(()=>{n.p.bankRef.id='f'.repeat(64)});
    }""")
    click('#mixToggle')
    p.locator('#channels').wait_for()
    wait(220)
    check('live sibling + persistent reason',ev("""peak(finalMeter)>.001&&g.nodes.filter(n=>n.k==='mix').length>=2&&
      [...all('#channels [data-status]')].find(e=>e.dataset.status===missingVoice).textContent.includes('Missing bank')&&
      $('missingVoices').textContent.includes('1 missing')"""))
    click('#audit')
    assert 'Missing bank' in p.locator('#tracebody').inner_text()
    click('#close')
    click('#library')
    assert 'Missing bank' in p.locator('#dialogbody').inner_text()
    click('#close')
    click('#undo')
    check('exact bank identity',ev('bankFor(by(missingVoice)).id===saved32'))
    # Replacing the source of an exclusive guided map reuses its ID and filter.
    select_node(ev("g.groups[0].id"))
    def cutoff(source):
        click('#new');click('[data-choice=control]')
        p.select_option('#controlTarget',label='Bass Bayan · Cutoff')
        p.select_option('#controlSource',source)
        click('#applyControl')
    cutoff('throttle')
    old_map=ev('selected')
    cutoff('brake')
    check('reuse exclusive map',ev("""id=>selected===id&&srcOf(id,'Value').k==='brake'&&
      srcOf(by(id).id,'Value')===first('brake')&&!first('throttle')&&
      g.nodes.filter(n=>n.k==='voice').length===4""",old_map))
    click('#undo')
    check('undo source replacement',ev("id=>srcOf(id,'Value').k==='throttle'&&!first('brake')",old_map))
    # Same filename and duration must not authenticate a different file.
    click('#stop')
    with tempfile.TemporaryDirectory() as td:
        path=Path(td)/'base.wav'
        content=bytearray((root.parent/'stage-01/fixture/base.wav').read_bytes())
        content[-41]^=7;path.write_bytes(content)
        project=Path(td)/'unavailable.json'
        saved=ev('copy(pack())')
        ref={'kind':'file','name':'base.wav','digest':'a'*64}
        saved['graph']['nodes'][0]['p']['source']=ref
        saved['graph']['engine']=ref
        project.write_text(json.dumps(saved))
        choose_project(project)
        scan(Path(td))
        assert ev("missing()&&engineFor(choiceSource())==null&&libraryEngines.size===1")
        assert 'different audio' in p.locator('#dialogbody').text_content()
        click('#close')
        ignition()
        assert ev('missing()&&peak(rack.get("car").meter)<1e-5&&peak(finalMeter)>.001')
    print('M3.2 packaged examples, nested diagnostics and digest checks passed')
finally:finish()
