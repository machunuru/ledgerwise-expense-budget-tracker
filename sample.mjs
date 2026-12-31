export function demo(month){
  const row=(day,title,category,amount,method)=>({date:month+'-'+String(day).padStart(2,'0'),title,category,amount,method,notes:'Fictional demo expense'})
  return {expenses:[
    row(1,'Apartment rent','Housing','12000','Bank transfer'),row(3,'Weekly groceries','Food & groceries','1450.50','UPI'),row(4,'Metro card top-up','Transport','500','UPI'),
    row(6,'Internet plan','Utilities','799','Card'),row(9,'Lunch with friends','Food & groceries','480','UPI'),row(12,'Books and course','Education','1250','Card'),
    row(13,'Pharmacy','Health','680','UPI'),row(17,'Electricity bill','Utilities','980','UPI'),row(21,'Weekend groceries','Food & groceries','1740','Card'),
    row(24,'Movie tickets','Entertainment','420','UPI'),row(26,'Office commute','Transport','650','Cash'),row(28,'Everyday essentials','Shopping','850','Card')
  ],budgets:[['Housing','12000'],['Food & groceries','5000'],['Transport','2000'],['Utilities','2400'],['Education','2000'],['Health','1000'],['Entertainment','800'],['Shopping','800']]}
}
