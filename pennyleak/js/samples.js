/* Synthetic sample data. Fictional businesses, .example email domains. */
window.PL_SAMPLE_INVOICES = [
 // daysLate: how many days past due on the "as of" date (negative = not yet due)
 {invoice:'INV-1041',client:'Lark Studio',email:'accounts@larkstudio.example',daysLate:-6,amount:1800,paid:0},
 {invoice:'INV-1038',client:'Bright Orchard Foods',email:'ap@brightorchard.example',daysLate:4,amount:2750,paid:0},
 {invoice:'INV-1036',client:'Northwind Cafe',email:'owner@northwindcafe.example',daysLate:11,amount:640,paid:0},
 {invoice:'INV-1033',client:'Tallow & Wick Candles',email:'hello@tallowwick.example',daysLate:19,amount:1250,paid:400},
 {invoice:'INV-1031',client:'Bright Orchard Foods',email:'ap@brightorchard.example',daysLate:34,amount:980,paid:0},
 {invoice:'INV-1029',client:'Kestrel Physio',email:'admin@kestrelphysio.example',daysLate:41,amount:1500,paid:0},
 {invoice:'INV-1027',client:'Lark Studio',email:'accounts@larkstudio.example',daysLate:27,amount:4200,paid:4200},
 {invoice:'INV-1024',client:'Mossgrove Landscaping',email:'office@mossgrove.example',daysLate:58,amount:2300,paid:0},
 {invoice:'INV-1020',client:'Quarry Lane Dental',email:'billing@quarrylane.example',daysLate:76,amount:3100,paid:1000},
 {invoice:'INV-1016',client:'Copper Kettle Bakery',email:'jo@copperkettle.example',daysLate:97,amount:860,paid:0},
 {invoice:'INV-1012',client:'Mossgrove Landscaping',email:'office@mossgrove.example',daysLate:122,amount:1450,paid:0},
 {invoice:'INV-1009',client:'Harlow Yoga',email:'team@harlowyoga.example',daysLate:63,amount:720,paid:720}
];
window.PL_SAMPLE_RECEIPTS = [
 {date:'2026-08-02',merchant:'DesignCloud',total:54.99,receipt_no:'DC-88120',notes:'Pro plan monthly subscription'},
 {date:'2026-08-08',merchant:'OfficeMart Supply',total:86.40,receipt_no:'OM-54001',notes:'Printer paper, pens, folders'},
 {date:'2026-08-14',merchant:'QuickStop Fuel',total:64.20,receipt_no:'QS-1180',notes:'Diesel'},
 {date:'2026-08-18',merchant:'CloudStore',total:9.99,receipt_no:'CS-2290',notes:'2TB storage plan'},
 {date:'2026-08-22',merchant:'Coffee Roasters Cafe',total:18.60,receipt_no:'CR-301',notes:'Client meeting coffee'},
 {date:'2026-08-26',merchant:'Rail Connect',total:42.00,receipt_no:'RC-7781',notes:'Train ticket to client site'},
 {date:'2026-09-02',merchant:'DesignCloud',total:54.99,receipt_no:'DC-89455',notes:'Pro plan monthly subscription'},
 {date:'2026-09-09',merchant:'OfficeMart Supply',total:112.35,receipt_no:'OM-55120',notes:'Toner, paper, desk organizer'},
 {date:'2026-09-09',merchant:'OfficeMart Supply',total:112.35,receipt_no:'OM-55120',notes:'Toner, paper, desk organizer (scanned twice)'},
 {date:'2026-09-12',merchant:'Pixel Ads Network',total:150.00,receipt_no:'PA-3301',notes:'Local search ads'},
 {date:'2026-09-18',merchant:'CloudStore',total:9.99,receipt_no:'CS-2391',notes:'2TB storage plan'},
 {date:'2026-09-21',merchant:'Grand Hotel Riverton',total:189.00,receipt_no:'GH-9021',notes:'1 night, client workshop'},
 {date:'2026-09-25',merchant:'Bistro 22',total:64.80,receipt_no:'B22-118',notes:'Team lunch'},
 {date:'2026-10-02',merchant:'DesignCloud',total:59.99,receipt_no:'DC-90772',notes:'Pro plan monthly subscription'},
 {date:'2026-10-05',merchant:'PowerGrid Energy',total:132.40,receipt_no:'PG-10-2026',notes:'Studio electricity bill'},
 {date:'2026-10-12',merchant:'Pixel Ads Network',total:150.00,receipt_no:'PA-3388',notes:'Local search ads'},
 {date:'2026-10-14',merchant:'QuickStop Fuel',total:77.15,receipt_no:'QS-1342',notes:'Diesel'},
 {date:'2026-10-18',merchant:'CloudStore',total:11.99,receipt_no:'CS-2502',notes:'2TB storage plan'},
 {date:'2026-10-19',merchant:'Rideway Taxi',total:23.50,receipt_no:'RW-5520',notes:'Taxi to airport'},
 {date:'2026-10-19',merchant:'Rideway Taxi',total:23.50,receipt_no:'RW-5521',notes:'Taxi to airport'},
 {date:'2026-10-27',merchant:'Paper Trail Print Shop',total:240.00,receipt_no:'PT-0042',notes:'Brochure printing'}
];
