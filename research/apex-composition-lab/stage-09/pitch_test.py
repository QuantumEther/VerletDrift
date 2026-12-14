"""Confirm that an edit changes the sounding source, including under real RPM."""
from tests import *
p.set_default_timeout(22000)

def check_voice(node, cents):
    expected=2*2**(cents/1200)
    wait(380)
    rate,level=ev("""id=>[rack.get(id).voice.playbackRate.value,peak(finalMeter)]""",node)
    print(node,cents,rate,level)
    assert abs(rate-expected)<.001 and level>.001

try:
    click('[data-pad="2"]')
    check_voice('c',350)
    p.select_option('#scaleSelect','hijaz')
    click('[data-pad="2"]')
    check_voice('c',400)
    third=p.get_by_label('Degree 3 cents',exact=True)
    third.fill('372')
    third.press('Enter')
    check_voice('c',372)
    open_factory('live')
    click('#go')
    p.wait_for_function('vehicle.mode==="running"')
    click('[data-listen="b"]')
    p.locator('#d-demand').press('End')
    p.wait_for_function('vehicle.rpm>5800')
    check_voice('reed',1200)
    click('[data-node="steps"] .title')
    high=p.get_by_label('High',exact=True)
    high.fill('2')
    high.press('Enter')
    check_voice('reed',350)
    assert ev('vehicle.rpm>5800 && peak(rack.get("sum").aMeter)<1e-5')
    # The approved workbench stops on history navigation. Replay the restored state.
    click('#undo')
    assert ev('!running && by("steps").p.hi===7 && !rack.size')
    click('#go')
    p.wait_for_function('vehicle.mode==="running"')
    p.locator('#d-demand').press('End')
    p.wait_for_function('vehicle.rpm>5800')
    check_voice('reed',1200)
    click('#stop')
    wait(430)
    assert peak()<1e-5 and not errors
finally:
    b.close()
    pw.stop()
