import {test,expect,type Page} from '@playwright/test'

async function login(page:Page){
 await page.goto('/alerts')
 await expect(page).toHaveURL(/login/)
 await page.getByLabel('Username or email').fill('examiner')
 await page.getByLabel('Password',{exact:true}).fill(process.env.TEST_PASSWORD!)
 await page.getByRole('button',{name:'Sign in'}).click()
}
test('private queue, preferences, filters and investigation',async({page})=>{
 test.skip(process.env.TEST_DEMO==='1')
 await login(page)
 await expect(page.getByText('Operations overview')).toBeVisible()
 await page.getByRole('link',{name:'Settings',exact:true}).click()
 await page.getByLabel('theme').selectOption('light')
 await page.reload()
 await expect(page.locator('html')).toHaveAttribute('data-theme','light')
 await page.getByLabel('theme').selectOption('dark')
 await page.getByRole('link',{name:'Event Explorer'}).click()
 await page.getByLabel('Import dataset').setInputFiles({name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{action:'deception.touch',host:'decoy',src:'192.0.2.1'}]))})
 await expect(page.getByText(/1 accepted/)).toBeVisible()
 await page.getByRole('link',{name:'Alert Center'}).click()
 await expect(page.getByRole('heading',{name:'Alert Center'})).toBeVisible()
 await page.getByLabel('Severity',{exact:true}).selectOption('High')
 await page.getByText('AL-1',{exact:true}).click()
 await expect(page.getByText('Why this alert fired')).toBeVisible()
 await page.getByText('Create incident').click()
 await page.getByText('Move to Triaged').click()
 await expect(page.getByText('Move to Investigating')).toBeVisible()
 await page.getByRole('link',{name:'Overview',exact:true}).click()
 await expect(page.getByText('Operations overview')).toBeVisible()
 for(const width of [1920,1440,1280,390]){
 await page.setViewportSize({width,height:900})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
})
