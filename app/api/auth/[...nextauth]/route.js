import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        // VALIDAR USUARIO EN SUPABASE
        const { data } = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/usuarios?email=eq." + credentials.email, {
          headers: { apikey: process.env.SUPABASE_SERVICE_KEY }
        }).then(r => r.json());

        if (!data || data.length === 0) return null;

        const usuario = data[0];

        if (credentials.password === usuario.password) {
          return usuario;
        }

        return null;
      }
    })
  ],
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login"
  }
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
