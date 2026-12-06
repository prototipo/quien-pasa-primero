"""Drive the contextual editor through its public controls for historical E2E cases."""
def control(page, selector):
    loc=page.locator(selector)
    if selector=='#network-overlay':
        if not page.locator('#network-display-detail').evaluate('(e)=>e.open'):page.locator('#network-display-detail summary').click()
        return loc
    if selector in ('#network-export','#network-random','#network-random-users','#network-random-regulated','#network-random-remaining'):
        if not page.locator('#network-menu').evaluate('(e)=>e.open'):
            page.locator('#network-menu summary').click()
        return loc
    if selector in ('#network-check','#network-reset','#network-replay','#network-uncertain','#network-next-phase') or selector.startswith('[data-net-pick='):
        if page.locator('#network-try').is_visible(): page.locator('#network-try').click()
        return loc
    if loc.count()==1:
        section=loc.evaluate("e=>e.closest('[data-edit-panel]')?.dataset.editPanel || ''")
        if section:
            if page.locator('#network-back').is_visible(): page.locator('#network-back').click()
            page.locator(f'[data-edit-section={section}]').click()
            if section=='signals':
                index=loc.evaluate("e=>e.dataset.netSign??e.dataset.netLight??e.dataset.netTurn?.split(':')[0]??null")
                if index is not None:
                    toggle=page.locator('#network-open')
                    if toggle.is_visible() and not toggle.is_checked():toggle.check()
                    page.locator('#network-signal-target').select_option(str(index))
                elif selector.startswith('[data-net-access-'):
                    toggle=page.locator('#network-open')
                    if toggle.is_visible() and toggle.is_checked():toggle.uncheck()
                    # In access view the corresponding access is selected by its visible option label.
                    name=loc.evaluate("e=>e.closest('.approach').querySelector('h4').textContent")
                    page.locator('#network-signal-target').select_option(label=name)
            elif section=='vehicles':
                name=loc.evaluate("e=>e.closest('.approach')?.querySelector('h4')?.textContent?.split(' ').at(-1)||''")
                if name: page.locator('#network-vehicle-target').select_option(name)
    if loc.count()==1 and not selector.endswith('summary'):
        for detail in loc.evaluate("e=>{const out=[];for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open)out.unshift(p.id||'');return out}"):
            if detail:page.locator('#'+detail+' > summary').click()
            else:loc.locator('xpath=ancestor::details[1]/summary').click()
    return loc
