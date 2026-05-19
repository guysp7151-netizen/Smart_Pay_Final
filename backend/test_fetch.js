fetch('http://localhost:3000/api/history/user_1779196955702')
  .then(res => res.json())
  .then(data => console.log(JSON.stringify(data, null, 2)))
  .catch(console.error);
