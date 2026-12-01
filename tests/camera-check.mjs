import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:800}});
await page.goto('http://localhost:3000');await page.getByRole('button',{name:'산책 시작하기'}).click();
await page.keyboard.down('w');await page.waitForTimeout(1900);await page.keyboard.up('w');
await page.keyboard.down('d');await page.waitForTimeout(2000);await page.keyboard.up('d');
await page.screenshot({path:'test-results/near-wall.png'});
await browser.close();
