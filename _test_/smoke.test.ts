describe('smoke', () => {
  it('runs in jsdom with jest-dom', () => {
    document.body.innerHTML = '<p>hi</p>';
    expect(document.body.querySelector('p')).toBeInTheDocument();
  });
});
