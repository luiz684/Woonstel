describe('Meu projeto Woonstel', () => {
  it('faz login como Síndico e vai para a tela inicial', () => {
    
    cy.visit('http://localhost:4200')

    
    cy.get('input').eq(0).type('12345678910') 
    cy.get('input[type="password"]').type('123456')

    cy.get('select').select('Síndico') 

    cy.get('input[type="checkbox"]').check()

    cy.get('button[type="submit"]').click()

    cy.url().should('include', '/dashboard')
    cy.contains('Bem-vindo').should('be.visible')
  })
})
